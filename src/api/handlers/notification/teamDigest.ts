import { and, eq, sql } from 'drizzle-orm';
import { db, schema } from '#api/db/db';
import { logger } from '#lib/logger';
import { m } from '#lib/paraglide/messages';
import { digestDue } from '#lib/helpers/notificationSchedule';
import { notificationTopicLabel } from '#lib/helpers/teamNotificationLabels';
import type { ChatInbox } from '#lib/helpers/chat';
import { MAIL_USER } from '#api/handlers/email/announcementEmails';
import { renderFixedEmail, errorText, sendingError } from '#api/handlers/email/emailDelivery';
import { mailTransport } from '#api/handlers/email/mailTransport';
import {
	preferencesOfMembers,
	schedulesOfUsers,
	workspacesOfConferences,
	type StoredSchedule
} from './notificationStore';
import { deliverSlackMessage } from './slackNotifications';
import { slackEscape } from './slackApi';
import {
	digestEntriesOf,
	type DigestEntry,
	type GroupCount,
	type InboxCount,
	type WaitingPaper
} from './digestEntries';

/**
 * The summary of what waits for a team member, every 1-3 days at their hour (German time), by mail
 * and/or on Slack (`notificationSchedule`): per conference they are on the team of and that is not
 * over, the unread messages of their inboxes and groups, the papers of their committees waiting
 * for a review (and how many of them came since the last summary), the open reports. Only the
 * topics they left in the summary; nothing at all when nothing waits. Like every notification it
 * names inboxes, committees and counts, never a person or a word of a message.
 *
 * One mail for every conference; on Slack one message per workspace, and what Slack cannot carry
 * (a conference without a workspace, an address unknown there) comes by mail instead. The
 * `send-emails` job sends what is due; who got one is `lastDigestAt`, set before sending, so two
 * runs send once, and given back when nothing of it went out, so the next run tries again. A
 * summary that went out on one way but not the other is not sent again.
 */

/** Whose summaries the conference's team gets: everybody on a team of a conference not over. */
async function loadMemberships(userIds?: readonly string[]) {
	return db.query.teamMember.findMany({
		where: {
			conference: { state: { ne: 'POST' } },
			...(userIds ? { userId: { in: [...userIds] } } : {})
		},
		columns: { id: true, userId: true, role: true, conferenceId: true },
		with: {
			conference: { columns: { title: true, startConference: true } },
			user: { columns: { ...MAIL_USER.columns } },
			functions: {
				columns: { id: true, committeeId: true, roleId: true, kind: true },
				with: {
					committee: { columns: { abbreviation: true } },
					role: { columns: { name: true } }
				}
			}
		}
	});
}

type Membership = Awaited<ReturnType<typeof loadMemberships>>[number];

/** What waits in a conference, for everybody on its team. */
interface ConferenceWaiting {
	inboxes: InboxCount[];
	groups: GroupCount[];
	papers: WaitingPaper[];
	openReports: number;
}

async function loadConferenceWaiting(conferenceId: string): Promise<ConferenceWaiting> {
	const [inboxes, groups, papers, reports] = await Promise.all([
		db.execute<{
			inbox: ChatInbox;
			committee_id: string | null;
			role_id: string | null;
			trusted_user_id: string | null;
			messages: number;
			chats: number;
		}>(
			sql`
				select c.inbox, c.committee_id, c.role_id, c.trusted_user_id,
					count(m.id)::int as messages, count(distinct c.id)::int as chats
				from chat c
					join chat_message m on m.chat_id = c.id and not m.from_team
						and (c.team_read_at is null or m.created_at > c.team_read_at)
				where c.conference_id = ${conferenceId} and c.kind = 'TEAM'
				group by c.inbox, c.committee_id, c.role_id, c.trusted_user_id`,
			'objects'
		),
		db.execute<{
			team_member_id: string;
			kind: 'COMMITTEE' | 'ROLE';
			committee_id: string | null;
			role_id: string | null;
			messages: number;
		}>(
			sql`
				select tm.id as team_member_id, c.kind, c.committee_id, c.role_id,
					count(distinct m.id)::int as messages
				from team_member tm
					join team_function f on f.team_member_id = tm.id
					join chat c on c.conference_id = tm.conference_id and (
						(c.kind = 'COMMITTEE' and f.kind in ('CHAIR', 'CONSULTANT') and c.committee_id = f.committee_id)
						or (c.kind = 'ROLE' and f.kind = 'ROLE_SUPPORT' and c.role_id = f.role_id))
					left join chat_read cr on cr.chat_id = c.id and cr.user_id = tm.user_id
					join chat_message m on m.chat_id = c.id and not m.from_team
						and (cr.read_at is null or m.created_at > cr.read_at)
				where tm.conference_id = ${conferenceId}
					and not exists (select 1 from chat_mute mu where mu.chat_id = c.id and mu.user_id = tm.user_id)
				group by tm.id, c.id, c.kind, c.committee_id, c.role_id`,
			'objects'
		),
		db.execute<{ committee_id: string; paper_id: string; handed_in: string }>(
			sql`
				select ai.committee_id, p.id as paper_id, extract(epoch from max(pv.created_at)) as handed_in
				from paper p
					join committee_agenda_item ai on ai.id = p.agenda_item_id
					join delegation d on d.id = p.delegation_id
					join paper_version pv on pv.paper_id = p.id
						and pv.status in ('SUBMITTED', 'REVISED') and not pv.edited_by_team
				where d.conference_id = ${conferenceId} and p.status in ('SUBMITTED', 'REVISED')
				group by ai.committee_id, p.id`,
			'objects'
		),
		db.query.chatReport.findMany({
			where: { conferenceId, status: 'OPEN' },
			columns: { id: true }
		})
	]);
	return {
		inboxes: inboxes.map((row) => ({
			inbox: row.inbox,
			committeeId: row.committee_id,
			roleId: row.role_id,
			trustedUserId: row.trusted_user_id,
			messages: row.messages,
			chats: row.chats
		})),
		groups: groups.map((row) => ({
			teamMemberId: row.team_member_id,
			kind: row.kind,
			committeeId: row.committee_id,
			roleId: row.role_id,
			messages: row.messages
		})),
		papers: papers.map((row) => ({
			committeeId: row.committee_id,
			paperId: row.paper_id,
			handedInAt: new Date(Number(row.handed_in) * 1000)
		})),
		openReports: reports.length
	};
}

/** One conference of a summary. */
interface DigestSection {
	conferenceId: string;
	conferenceTitle: string;
	entries: DigestEntry[];
}

/** A line of the summary, in the locale it is rendered in. */
function digestLine(entry: DigestEntry): string {
	switch (entry.kind) {
		case 'inbox':
			return m.digestLineInbox({
				inbox: notificationTopicLabel(entry.label),
				messages: entry.messages,
				chats: entry.chats
			});
		case 'group':
			return m.digestLineGroup({
				group: notificationTopicLabel(entry.label),
				messages: entry.messages
			});
		case 'papers':
			return m.digestLinePapers({
				committee: entry.committeeAbbreviation,
				waiting: entry.waiting,
				fresh: entry.fresh
			});
		case 'reports':
			return m.digestLineReports({ open: entry.open });
	}
}

const teamPage = ({ origin, conferenceId }: { origin: string; conferenceId: string }) =>
	`${origin}/dashboard/${conferenceId}`;

/** The summary as a mail: a list line per entry, each led by its conference when there are several. */
function renderDigestEmail({
	user,
	sections,
	origin,
	test
}: {
	user: Membership['user'];
	sections: readonly DigestSection[];
	origin: string;
	test: boolean;
}) {
	const [only] = sections;
	return renderFixedEmail({
		recipient: user,
		conferenceTitle: sections.length === 1 && only ? only.conferenceTitle : 'MUNify DELEGATOR',
		content: () => {
			const subject = m.digestSubject();
			return {
				subject: test ? m.notificationTestSubject({ subject }) : subject,
				heading: m.digestHeading(),
				paragraphs: [m.digestIntro()],
				items: sections.flatMap((section) =>
					section.entries.map((entry) =>
						sections.length === 1
							? digestLine(entry)
							: `${section.conferenceTitle}: ${digestLine(entry)}`
					)
				),
				button:
					sections.length === 1 && only
						? {
								label: m.digestButton(),
								url: teamPage({ origin, conferenceId: only.conferenceId })
							}
						: { label: m.digestButtonDashboard(), url: `${origin}/dashboard` }
			};
		}
	});
}

/** The summary of some conferences as one Slack message. */
const digestSlackText = ({
	sections,
	origin,
	test
}: {
	sections: readonly DigestSection[];
	origin: string;
	test: boolean;
}) =>
	[
		...(test ? [m.notificationTestSlackPrefix()] : []),
		m.slackDigestHeading(),
		...sections.flatMap((section) => [
			'',
			`*${slackEscape(section.conferenceTitle)}*`,
			...section.entries.map((entry) => `• ${slackEscape(digestLine(entry))}`),
			`<${teamPage({ origin, conferenceId: section.conferenceId })}|${m.slackOpenConference()}>`
		])
	].join('\n');

/** What a user's summary holds now, conference by conference (none without anything waiting). */
async function sectionsOf({
	memberships,
	since,
	until,
	waitingOf
}: {
	memberships: readonly Membership[];
	since: Date | null;
	until: Date;
	waitingOf: (conferenceId: string) => Promise<ConferenceWaiting>;
}): Promise<DigestSection[]> {
	const preferences = await preferencesOfMembers({
		teamMemberIds: memberships.map((member) => member.id),
		channel: 'DIGEST'
	});
	const sections: DigestSection[] = [];
	for (const member of memberships.toSorted(
		(a, b) => a.conference.startConference.getTime() - b.conference.startConference.getTime()
	)) {
		const waiting = await waitingOf(member.conferenceId);
		const entries = digestEntriesOf({
			member,
			preferences: preferences.get(member.id) ?? [],
			...waiting,
			since,
			until
		});
		if (entries.length > 0) {
			sections.push({
				conferenceId: member.conferenceId,
				conferenceTitle: member.conference.title,
				entries
			});
		}
	}
	return sections;
}

/** Sends the summary by mail; whether it went out. */
async function mailDigest({
	user,
	sections,
	origin,
	test
}: {
	user: Membership['user'];
	sections: readonly DigestSection[];
	origin: string;
	test: boolean;
}) {
	try {
		const { subject, html, text } = await renderDigestEmail({ user, sections, origin, test });
		const error = sendingError(
			await mailTransport.sendEmail({ to: user.email, subject, html, text })
		);
		if (error) logger.warn('Sending a summary by mail failed', { userId: user.id, error });
		return error === undefined;
	} catch (error) {
		logger.error('Sending a summary by mail failed', { userId: user.id, error: errorText(error) });
		return false;
	}
}

/**
 * Sends the sections on Slack, one message per workspace; answers whether any went out and the
 * sections Slack could not carry (no workspace, an address unknown there, Slack refused).
 */
async function slackDigest({
	member,
	sections,
	origin,
	test
}: {
	member: Membership;
	sections: readonly DigestSection[];
	origin: string;
	test: boolean;
}) {
	const workspaces = await workspacesOfConferences(sections.map((section) => section.conferenceId));
	const perWorkspace = Map.groupBy(
		sections,
		(section) => workspaces.get(section.conferenceId)?.id ?? ''
	);
	const missed: DigestSection[] = [...(perWorkspace.get('') ?? [])];
	let sent = false;
	for (const [workspaceId, own] of perWorkspace) {
		const workspace = workspaceId && own[0] ? workspaces.get(own[0].conferenceId) : undefined;
		if (!workspace) continue;
		const delivered = await deliverSlackMessage({
			recipients: { workspace },
			member,
			text: () => digestSlackText({ sections: own, origin, test })
		});
		if (delivered) sent = true;
		else missed.push(...own);
	}
	return { sent, missed };
}

/**
 * Sends a user their summary on the channels of `schedule`: on Slack per workspace, by mail what
 * Slack could not carry (or everything, when they want it by mail). Answers whether anything went
 * out; `undefined` when nothing waits.
 */
async function deliverDigest({
	memberships,
	schedule,
	since,
	until,
	origin,
	test,
	waitingOf
}: {
	memberships: readonly Membership[];
	schedule: Pick<StoredSchedule, 'digestEmail' | 'digestSlack'>;
	since: Date | null;
	/** When this summary is due; what was handed in after it is the next one's news. */
	until: Date;
	origin: string;
	test: boolean;
	waitingOf: (conferenceId: string) => Promise<ConferenceWaiting>;
}): Promise<boolean | undefined> {
	const [first] = memberships;
	if (!first) return undefined;
	const sections = await sectionsOf({ memberships, since, until, waitingOf });
	if (sections.length === 0) return undefined;

	const slack = schedule.digestSlack
		? await slackDigest({ member: first, sections, origin, test })
		: { sent: false, missed: [] };
	// in the order of the conferences, whichever way each came to need the mail
	const mailed = schedule.digestEmail
		? sections
		: sections.filter((section) => slack.missed.includes(section));
	const mailSent =
		mailed.length > 0
			? await mailDigest({ user: first.user, sections: mailed, origin, test })
			: false;
	return slack.sent || mailSent;
}

/** Loads each conference's waiting things once per run. */
function waitingCache() {
	const loaded = new Map<string, Promise<ConferenceWaiting>>();
	return (conferenceId: string) => {
		let waiting = loaded.get(conferenceId);
		if (!waiting) {
			waiting = loadConferenceWaiting(conferenceId);
			loaded.set(conferenceId, waiting);
		}
		return waiting;
	};
}

/**
 * Takes the user's summary due at `now`: sets `lastDigestAt` unless another run did since it was
 * `previous`. Whether this run got it.
 */
async function claimDigest({
	userId,
	previous,
	now
}: {
	userId: string;
	previous: Date | null;
	now: Date;
}) {
	const table = schema.notificationSchedule;
	const rows = await db
		.insert(table)
		.values({ userId, lastDigestAt: now })
		.onConflictDoUpdate({
			target: table.userId,
			set: { lastDigestAt: now },
			setWhere: previous
				? sql`${table.lastDigestAt} = ${previous}`
				: sql`${table.lastDigestAt} is null`
		})
		.returning({ userId: table.userId });
	return rows.length > 0;
}

/**
 * Gives a claimed summary back when nothing of it went out (mail and Slack both failed): the next
 * run tries again, and what was new stays new. Unless another run took a newer one since.
 */
async function releaseDigest({
	userId,
	previous,
	claimedAt
}: {
	userId: string;
	previous: Date | null;
	claimedAt: Date;
}) {
	const table = schema.notificationSchedule;
	await db
		.update(table)
		.set({ lastDigestAt: previous })
		.where(and(eq(table.userId, userId), eq(table.lastDigestAt, claimedAt)));
}

/**
 * Sends one user their due summary: claims it, sends it, and gives the claim back when nothing of
 * it went out or building it failed, so the next run tries again. Whether it went out.
 */
async function sendDigestOf({
	userId,
	memberships,
	schedule,
	origin,
	now,
	waitingOf
}: {
	userId: string;
	memberships: readonly Membership[];
	schedule: StoredSchedule;
	origin: string;
	now: Date;
	waitingOf: (conferenceId: string) => Promise<ConferenceWaiting>;
}) {
	const previous = schedule.lastDigestAt;
	if (!(await claimDigest({ userId, previous, now }))) return false;
	try {
		const went = await deliverDigest({
			memberships,
			schedule,
			since: previous,
			until: now,
			origin,
			test: false,
			waitingOf
		});
		if (went === false) await releaseDigest({ userId, previous, claimedAt: now });
		return went === true;
	} catch (error) {
		// what failed before anything went out is tried again by the next run
		await releaseDigest({ userId, previous, claimedAt: now }).catch(() => undefined);
		throw error;
	}
}

/** Sends every summary that is due at `now` (`digestDue`); answers how many went out. */
export async function sendDueDigests({ origin, now = new Date() }: { origin: string; now?: Date }) {
	const memberships = await loadMemberships();
	const byUser = Map.groupBy(memberships, (member) => member.userId);
	const schedules = await schedulesOfUsers([...byUser.keys()]);
	const waitingOf = waitingCache();
	let sent = 0;
	for (const [userId, theirs] of byUser) {
		const schedule = schedules.get(userId);
		if (!schedule || !digestDue({ schedule, lastDigestAt: schedule.lastDigestAt, now })) continue;
		try {
			const went = await sendDigestOf({
				userId,
				memberships: theirs,
				schedule,
				origin,
				now,
				waitingOf
			});
			if (went) sent++;
		} catch (error) {
			logger.error('Sending a summary failed', { userId, error });
		}
	}
	return sent;
}

/** What sending a summary by hand came to. */
export type DigestPreviewResult = 'SENT' | 'NOTHING' | 'UNAVAILABLE';

/**
 * Sends a user their summary now, as a test, on the channels they chose (by mail while they want
 * none), whatever the schedule says; the next one still comes on time.
 */
export async function sendDigestPreview({
	userId,
	origin
}: {
	userId: string;
	origin: string;
}): Promise<DigestPreviewResult> {
	const [memberships, schedules] = await Promise.all([
		loadMemberships([userId]),
		schedulesOfUsers([userId])
	]);
	const schedule = schedules.get(userId);
	if (!schedule) return 'UNAVAILABLE';
	const went = await deliverDigest({
		memberships,
		schedule,
		since: schedule.lastDigestAt,
		until: new Date(),
		origin,
		test: true,
		waitingOf: waitingCache()
	});
	if (went === undefined) return 'NOTHING';
	return went ? 'SENT' : 'UNAVAILABLE';
}
