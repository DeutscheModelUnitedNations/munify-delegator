import { and, eq, inArray, sql } from 'drizzle-orm';
import { emailLogPubsub } from '#api/pubsub';
import { db, schema, type Transaction } from '#api/db/db';
import { logger } from '#lib/logger';
import { m } from '#lib/paraglide/messages';
import type { NotificationChannel } from '#lib/helpers/teamNotifications';
import {
	newestPerPaper,
	paperChannelsOf,
	papersDue,
	takeBackFrom,
	toldSoFarOf,
	type TellingStatus
} from './paperNoticeRules';
import { MAIL_USER } from '#api/handlers/email/announcementEmails';
import {
	loadWording,
	renderFixedEmail,
	deliver,
	type ConferenceWording
} from '#api/handlers/email/emailDelivery';
import {
	paperSubmissionValues,
	renderPaperSubmittedEmail,
	submittedPaperUrl,
	type SubmittedPaper
} from '#api/handlers/email/paperSubmittedEmail';
import type { SnapshotUser } from '#api/handlers/email/dueEmails';
import { preferencesOfMembers, schedulesOfUsers, workspaceOfConference } from './notificationStore';
import { deliverSlackMessage, paperSlackText } from './slackNotifications';
import { slackEscape } from './slackApi';

/**
 * Tells a committee's chairs and consultants on the paper team of the papers submitted there, by
 * mail and on Slack, each as they chose (`COMMITTEE_PAPERS`, by default only in the summary). What
 * was submitted since a member was last told on a channel waits their delay, and after a
 * notification the next waits their pause (`notificationSchedule`); then one notification names
 * everything waiting: one paper as before, several as a list. Only versions the authors handed in
 * (submitted or revised, not the team's edits) of papers still waiting for a review count, from
 * the last week at most.
 *
 * Runs right after a submission (for members without a delay) and in the `send-emails` job. What
 * is due is written down as told under a lock per member, committee and channel, then sent outside
 * it, so two runs tell once. What a member was told is the log: the mails (`emailLog`,
 * `PAPER_SUBMITTED`, keyed by the newest version told; a failed or stuck one is tried again,
 * `toldSoFarOf`) and the Slack messages (`slackNotification`, `papers:<committee>` /
 * `paper:<paper>` before, keyed the same; taken back when Slack did not reach the member).
 */

const LOOKBACK_DAYS = 7;
const SLACK_KEY_PREFIX = 'papers:';

const HANDED_IN = ['SUBMITTED', 'REVISED'] as const;

/** A version waiting to be told, as the notifications describe it. */
interface PendingVersion extends SubmittedPaper {
	submittedAt: Date;
}

/** The members of the conference who may hear of papers, with everything deciding what they hear. */
async function loadMembers(conferenceId: string) {
	const members = await db.query.teamMember.findMany({
		where: { conferenceId },
		columns: { id: true, userId: true, role: true },
		with: {
			user: {
				columns: { ...MAIL_USER.columns, messageNotificationEmails: true }
			},
			functions: { columns: { id: true, committeeId: true, roleId: true, kind: true } }
		}
	});
	const [preferences, schedules] = await Promise.all([
		preferencesOfMembers({ teamMemberIds: members.map((member) => member.id) }),
		schedulesOfUsers(members.map((member) => member.userId))
	]);
	return members.flatMap((member) => {
		const schedule = schedules.get(member.userId);
		return schedule ? [{ ...member, preferences: preferences.get(member.id) ?? [], schedule }] : [];
	});
}

type PaperMember = Awaited<ReturnType<typeof loadMembers>>[number];

type Tx = Transaction;

/**
 * What a member was told of the committee's papers on a channel: the newest version told about
 * (`toldUpTo`), and when (`lastToldAt`).
 */
async function toldSoFar({
	tx,
	member,
	conferenceId,
	committeeId,
	channel,
	now
}: {
	tx: Tx;
	member: PaperMember;
	conferenceId: string;
	committeeId: string;
	channel: NotificationChannel;
	now: Date;
}) {
	const rows =
		channel === 'EMAIL'
			? sql`select pv.paper_id, extract(epoch from pv.created_at) as version_at,
					extract(epoch from el.created_at) as told_at, el.status,
					extract(epoch from el.updated_at) as updated_at,
					(select count(*)::int from email_log f
						where f.conference_id = el.conference_id and f.kind = 'PAPER_SUBMITTED'
							and f.user_id = el.user_id and f.subject_key = el.subject_key
							and f.status = 'FAILED') as failed
				from email_log el join paper_version pv on pv.id = el.subject_key
				where el.conference_id = ${conferenceId} and el.kind = 'PAPER_SUBMITTED'
					and el.user_id = ${member.userId}`
			: sql`select pv.paper_id, extract(epoch from pv.created_at) as version_at,
					extract(epoch from sn.created_at) as told_at, 'SENT' as status,
					extract(epoch from sn.created_at) as updated_at, 0 as failed
				from slack_notification sn join paper_version pv on pv.id = sn.subject_id
				where sn.team_member_id = ${member.id} and sn.inbox_key like 'paper%'`;
	const told = await tx.execute<{
		version_at: string;
		told_at: string;
		status: TellingStatus;
		updated_at: string;
		failed: number;
	}>(
		sql`select t.* from (${rows}) t
				join paper p on p.id = t.paper_id
				join committee_agenda_item ai on ai.id = p.agenda_item_id
			where ai.committee_id = ${committeeId}`,
		'objects'
	);
	const at = (epoch: string) => new Date(Number(epoch) * 1000);
	return toldSoFarOf({
		tellings: told.map((row) => ({
			versionAt: at(row.version_at),
			toldAt: at(row.told_at),
			status: row.status,
			updatedAt: at(row.updated_at),
			failed: Number(row.failed)
		})),
		now
	});
}

/** The versions handed in since `after` in the committee whose paper still waits for a review. */
async function pendingVersions({
	tx,
	committeeId,
	after,
	conferenceTitle
}: {
	tx: Tx;
	committeeId: string;
	after: Date;
	conferenceTitle: string;
}): Promise<PendingVersion[]> {
	const versions = await tx.query.paperVersion.findMany({
		where: {
			status: { in: [...HANDED_IN] },
			editedByTeam: false,
			createdAt: { gt: after },
			paper: { status: { in: [...HANDED_IN] }, agendaItem: { committeeId } }
		},
		columns: { id: true, version: true, status: true, createdAt: true },
		with: {
			paper: {
				columns: { id: true, type: true },
				with: {
					agendaItem: {
						columns: { title: true },
						with: { committee: { columns: { id: true, abbreviation: true } } }
					},
					delegation: {
						columns: { conferenceId: true },
						with: {
							assignedRole: {
								columns: { id: true, kind: true, name: true, nationAlpha3Code: true }
							}
						}
					}
				}
			}
		},
		orderBy: { createdAt: 'asc' }
	});
	return versions.flatMap((version): PendingVersion[] => {
		const { paper } = version;
		const committee = paper.agendaItem?.committee;
		if (!paper.agendaItem || !committee) return [];
		return [
			{
				paperId: paper.id,
				versionId: version.id,
				conferenceId: paper.delegation.conferenceId,
				conferenceTitle,
				committeeId: committee.id,
				committeeAbbreviation: committee.abbreviation,
				agendaItem: paper.agendaItem.title,
				type: paper.type,
				status: version.status,
				version: version.version,
				role: paper.delegation.assignedRole ?? null,
				submittedAt: version.createdAt
			}
		];
	});
}

/** Where the committee's papers open. */
const committeePapersUrl = ({ origin, conferenceId }: { origin: string; conferenceId: string }) =>
	`${origin}/dashboard/${conferenceId}/paperhub`;

/** One line naming a paper in a list. */
const paperLine = ({
	paper,
	escape
}: {
	paper: SubmittedPaper;
	escape?: (text: string) => string;
}) => m.paperNoticeListLine(paperSubmissionValues({ paper, escape }));

/** The mail about several papers at once. */
function renderPapersEmail({
	recipient,
	papers,
	origin,
	wording
}: {
	recipient: SnapshotUser;
	papers: readonly [SubmittedPaper, ...SubmittedPaper[]];
	origin: string;
	wording: ConferenceWording;
}) {
	const [first] = papers;
	return renderFixedEmail({
		recipient,
		conferenceTitle: first.conferenceTitle,
		wording,
		content: () => ({
			subject: m.paperNoticeManySubject({
				count: papers.length,
				committee: first.committeeAbbreviation
			}),
			heading: m.paperNoticeManyHeading({
				count: papers.length,
				committee: first.committeeAbbreviation
			}),
			paragraphs: [m.paperNoticeManyIntro({ conference: first.conferenceTitle })],
			items: papers.map((paper) => paperLine({ paper })),
			button: {
				label: m.emailAutoPaperSubmittedButton(),
				url: committeePapersUrl({ origin, conferenceId: first.conferenceId })
			}
		})
	});
}

/** The Slack message about several papers at once. */
const papersSlackText = ({
	papers,
	origin
}: {
	papers: readonly [SubmittedPaper, ...SubmittedPaper[]];
	origin: string;
}) => {
	const [first] = papers;
	return [
		m.slackPapersSubmitted({
			count: papers.length,
			committee: slackEscape(first.committeeAbbreviation),
			conference: slackEscape(first.conferenceTitle)
		}),
		...papers.map((paper) => `• ${paperLine({ paper, escape: slackEscape })}`),
		`<${committeePapersUrl({ origin, conferenceId: first.conferenceId })}|${m.slackOpenPaper()}>`
	].join('\n');
};

interface Telling {
	member: PaperMember;
	conferenceId: string;
	committeeId: string;
	channel: NotificationChannel;
	origin: string;
	now: Date;
	conferenceTitle: string;
	wording: () => Promise<ConferenceWording>;
	workspace: Awaited<ReturnType<typeof workspaceOfConference>>;
}

/** What is to be told, as a list of papers (newest version each) and the newest version of all. */
interface DuePapers {
	papers: readonly [SubmittedPaper, ...SubmittedPaper[]];
	newestVersionId: string;
}

/** What waits for the member in the committee on the channel and is due now; undefined if nothing. */
async function duePapers({
	tx,
	telling
}: {
	tx: Tx;
	telling: Telling;
}): Promise<DuePapers | undefined> {
	const { member, conferenceId, committeeId, channel, now } = telling;
	const { toldUpTo, lastToldAt, inFlight } = await toldSoFar({
		tx,
		member,
		conferenceId,
		committeeId,
		channel,
		now
	});
	// the notification before is still on its way: wait for how it ends
	if (inFlight) return undefined;
	const floor = new Date(now.getTime() - LOOKBACK_DAYS * 86_400_000);
	const after = toldUpTo && toldUpTo > floor ? toldUpTo : floor;
	const pending = await pendingVersions({
		tx,
		committeeId,
		after,
		conferenceTitle: telling.conferenceTitle
	});
	if (!papersDue({ pending, lastToldAt, schedule: member.schedule, now })) return undefined;
	const [first, ...rest] = newestPerPaper(pending);
	const newest = pending.at(-1);
	return first && newest
		? { papers: [first, ...rest], newestVersionId: newest.versionId }
		: undefined;
}

/** The lock per member, committee and channel that claims and takebacks of papers run under. */
async function lockPapers({ tx, telling }: { tx: Tx; telling: Telling }) {
	const { member, committeeId, channel } = telling;
	await tx.execute(
		sql`select pg_advisory_xact_lock(hashtextextended(${`papers:${member.id}:${committeeId}:${channel}`}, 0))`
	);
}

/** What a run wrote down as told before sending it: the mail's log row, or the Slack row. */
interface Claimed {
	due: DuePapers;
	logId: string;
}

/**
 * Writes down what is due as told, under the lock: the mail's log row (`SENDING`) or the Slack
 * row. A run after this one sees it and tells nothing twice. Nothing is sent here, so the
 * transaction needs no second connection and holds the lock only briefly.
 */
async function claimPapers(telling: Telling): Promise<Claimed | undefined> {
	const { member, conferenceId, committeeId, channel } = telling;
	return db.transaction(async (tx) => {
		await lockPapers({ tx, telling });
		const due = await duePapers({ tx, telling });
		if (!due) return undefined;
		const [row] =
			channel === 'EMAIL'
				? await tx
						.insert(schema.emailLog)
						.values({
							conferenceId,
							kind: 'PAPER_SUBMITTED',
							userId: member.userId,
							subjectKey: due.newestVersionId,
							trigger: 'MANUAL',
							sentById: null,
							status: 'SENDING',
							attempts: 1,
							email: member.user.email
						})
						.returning({ id: schema.emailLog.id })
				: await tx
						.insert(schema.slackNotification)
						.values({
							teamMemberId: member.id,
							inboxKey: `${SLACK_KEY_PREFIX}${committeeId}`,
							subjectId: due.newestVersionId
						})
						.returning({ id: schema.slackNotification.id });
		return row ? { due, logId: row.id } : undefined;
	});
}

/** The mail about what is due, one paper as before, several as a list; its log row settled. */
async function mailPapers({ telling, claimed }: { telling: Telling; claimed: Claimed }) {
	const { member, origin } = telling;
	const { due, logId } = claimed;
	emailLogPubsub.created();
	const [first] = due.papers;
	// everything that can fail after the claim happens in `render`, which `deliver` settles as
	// FAILED: the row never stays SENDING, so a later run tries again
	const error = await deliver({
		logIds: [logId],
		to: member.user.email,
		render: async () => {
			const wording = await telling.wording();
			return due.papers.length === 1
				? renderPaperSubmittedEmail({ recipient: member.user, paper: first, origin, wording })
				: renderPapersEmail({ recipient: member.user, papers: due.papers, origin, wording });
		}
	});
	emailLogPubsub.updated(logId);
	if (error) {
		logger.warn('Telling submitted papers by mail failed', { teamMemberId: member.id, error });
	}
}

/**
 * The Slack message about what is due; its row is taken back when it did not reach the member,
 * together with the rows claimed after it (`takeBackFrom`).
 */
async function slackPapers({ telling, claimed }: { telling: Telling; claimed: Claimed }) {
	const { member, origin, workspace } = telling;
	const { due, logId } = claimed;
	const [first] = due.papers;
	const delivered =
		!!workspace &&
		(await deliverSlackMessage({
			recipients: { workspace },
			member,
			text: () =>
				due.papers.length === 1
					? paperSlackText({ paper: first, url: submittedPaperUrl({ origin, paper: first }) })
					: papersSlackText({ papers: due.papers, origin })
		}));
	if (!delivered) {
		// under the claims' own lock: no new claim slips in between reading and taking back
		const log = schema.slackNotification;
		await db.transaction(async (tx) => {
			await lockPapers({ tx, telling });
			const claims = await tx
				.select({ id: log.id, createdAt: log.createdAt })
				.from(log)
				.where(
					and(
						eq(log.teamMemberId, member.id),
						eq(log.inboxKey, `${SLACK_KEY_PREFIX}${telling.committeeId}`)
					)
				);
			await tx.delete(log).where(inArray(log.id, takeBackFrom({ failedId: logId, claims })));
		});
	}
}

/** Tells one member on one channel what waits in the committee, if it is due. */
async function tellPapers(telling: Telling) {
	const claimed = await claimPapers(telling);
	if (!claimed) return;
	if (telling.channel === 'EMAIL') await mailPapers({ telling, claimed });
	else await slackPapers({ telling, claimed });
}

/**
 * Tells the members of the conference (of one committee, with `committeeId`) what was submitted
 * and is due (`papersDue`). Each member and channel on its own: one failing does not keep the
 * others from being told.
 */
export async function tellPendingPapers({
	conferenceId,
	committeeId,
	origin,
	now = new Date()
}: {
	conferenceId: string;
	committeeId?: string;
	origin: string;
	now?: Date;
}) {
	const [members, workspace, conference] = await Promise.all([
		loadMembers(conferenceId),
		workspaceOfConference(conferenceId),
		db.query.conference.findFirst({ where: { id: conferenceId }, columns: { title: true } })
	]);
	if (!conference) return;
	let wording: Promise<ConferenceWording> | undefined;
	const loadOnce = () => (wording ??= loadWording(conferenceId));
	for (const member of members) {
		const channels = paperChannelsOf({ member, slackAvailable: !!workspace }).filter(
			(one) => !committeeId || one.committeeId === committeeId
		);
		for (const { committeeId: committee, channel } of channels) {
			try {
				await tellPapers({
					member,
					conferenceId,
					committeeId: committee,
					channel,
					origin,
					now,
					conferenceTitle: conference.title,
					wording: loadOnce,
					workspace
				});
			} catch (error) {
				logger.error('Telling submitted papers failed', {
					error,
					teamMemberId: member.id,
					channel
				});
			}
		}
	}
}
