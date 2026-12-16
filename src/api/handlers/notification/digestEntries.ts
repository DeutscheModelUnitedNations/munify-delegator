import { m } from '#lib/paraglide/messages';
import { notificationTopicLabel } from '#lib/helpers/teamNotificationLabels';
import { digestDue, type NotificationScheduleSettings } from '#lib/helpers/notificationSchedule';
import {
	groupTopicsOf,
	hearsOfReports,
	paperTopicsOf,
	topicOfInbox,
	wantsNotification,
	type NotifiedGroup,
	type NotifiedInbox,
	type NotifiedMember,
	type StoredPreference,
	type TopicKey
} from '#lib/helpers/teamNotifications';
import { reviewedPapersPath } from '#lib/helpers/reviewedPapers';
import type { MailItem } from '#api/handlers/email/templates/inlineLinks';
import { slackEscape } from './slackApi';

/**
 * What a member's summary lists of one conference: the pure part of `teamDigest.ts`, which loads
 * what waits and sends it. Only topics the member left in the summary (`DIGEST`), only what waits.
 */

/** Unread messages of a team inbox: how many, in how many chats. */
export interface InboxCount extends NotifiedInbox {
	messages: number;
	chats: number;
}

/** Unread messages of a group, as one member has not read them. */
export interface GroupCount extends NotifiedGroup {
	teamMemberId: string;
	messages: number;
}

/** A paper of a committee waiting for a review, and when its last version was handed in. */
export interface WaitingPaper {
	committeeId: string;
	agendaItemId: string;
	paperId: string;
	handedInAt: Date;
}

/** What a function names, for the labels. */
export interface DigestFunction {
	id: string;
	committeeId: string | null;
	roleId?: string | null;
	kind: string;
	committee?: { abbreviation: string } | null;
	role?: { name: string | null } | null;
}

/** An agenda item the member follows with the summary on (`agendaItemSubscription.digest`). */
export interface DigestAgendaItem {
	agendaItemId: string;
	title: string;
	committeeId: string;
	committeeAbbreviation: string;
}

/** The followed agenda items of each member, from their follows and the agenda items they name. */
export function followedItemsByMember({
	subscriptions,
	items
}: {
	subscriptions: readonly { teamMemberId: string; agendaItemId: string }[];
	items: readonly {
		id: string;
		title: string;
		committeeId: string;
		committee: { abbreviation: string } | null;
	}[];
}): Map<string, DigestAgendaItem[]> {
	const itemById = new Map(items.map((item) => [item.id, item]));
	const byMember = new Map<string, DigestAgendaItem[]>();
	for (const { teamMemberId, agendaItemId } of subscriptions) {
		const item = itemById.get(agendaItemId);
		if (!item) continue;
		byMember.set(teamMemberId, [
			...(byMember.get(teamMemberId) ?? []),
			{
				agendaItemId,
				title: item.title,
				committeeId: item.committeeId,
				committeeAbbreviation: item.committee?.abbreviation ?? ''
			}
		]);
	}
	return byMember;
}

export interface DigestMember extends NotifiedMember {
	id: string;
	functions: readonly DigestFunction[];
	/** The agenda items they follow in the summary; none when left out. */
	followedAgendaItems?: readonly DigestAgendaItem[];
	/**
	 * The papers they reviewed that changed since the last summary (`reviewedPaperNotices.ts`), when
	 * they want them in it; listed on their own line and left out of the committee and agenda item lines.
	 */
	changedReviewedPapers?: readonly ChangedReviewedPaper[];
}

/**
 * A changed paper the member reviewed, as the summary lists it: `describe` names it in the locale
 * the summary is rendered in, what the team wrote passed through `escape`.
 */
export interface ChangedReviewedPaper {
	paperId: string;
	describe: (escape?: (text: string) => string) => string;
}

/** What a line is about, named as the settings page names its topic. */
export interface DigestLabel {
	topic: TopicKey['topic'];
	functionKind: string | null;
	committeeAbbreviation: string | null;
	roleName: string | null;
}

export type DigestEntry =
	| { kind: 'inbox'; label: DigestLabel; messages: number; chats: number }
	| { kind: 'group'; label: DigestLabel; messages: number }
	| { kind: 'papers'; committeeAbbreviation: string; waiting: number; fresh: number }
	| {
			kind: 'agendaItemPapers';
			agendaItemTitle: string;
			committeeAbbreviation: string;
			waiting: number;
			fresh: number;
	  }
	| { kind: 'reviewedPapers'; papers: readonly ChangedReviewedPaper[] }
	| { kind: 'reports'; open: number };

const labelOf = ({ key, member }: { key: TopicKey; member: DigestMember }): DigestLabel => {
	const held = member.functions.find((fn) => fn.id === key.teamFunctionId);
	return {
		topic: key.topic,
		functionKind: held?.kind ?? null,
		committeeAbbreviation: held?.committee?.abbreviation ?? null,
		roleName: held?.role?.name ?? null
	};
};

type Wants = (key: TopicKey) => boolean;

function inboxEntries({
	member,
	inboxes,
	wants
}: {
	member: DigestMember;
	inboxes: readonly InboxCount[];
	wants: Wants;
}): DigestEntry[] {
	return inboxes.flatMap((inbox): DigestEntry[] => {
		const key = topicOfInbox({ member, inbox });
		if (!key || !wants(key) || inbox.messages === 0) return [];
		const label = labelOf({ key, member });
		return [{ kind: 'inbox', label, messages: inbox.messages, chats: inbox.chats }];
	});
}

function groupEntries({
	member,
	groups,
	wants
}: {
	member: DigestMember;
	groups: readonly GroupCount[];
	wants: Wants;
}): DigestEntry[] {
	return groups
		.filter((group) => group.teamMemberId === member.id && group.messages > 0)
		.flatMap((group): DigestEntry[] => {
			const key = groupTopicsOf({ member, group }).find(wants);
			return key
				? [{ kind: 'group', label: labelOf({ key, member }), messages: group.messages }]
				: [];
		});
}

/** The committees whose papers the member wants in the summary, with their abbreviation. */
function paperCommittees({ member, wants }: { member: DigestMember; wants: Wants }) {
	const committees = new Map<string, string>();
	for (const held of member.functions) {
		const committeeId = held.committeeId;
		if (!committeeId || committees.has(committeeId)) continue;
		if (paperTopicsOf({ member, committeeId }).some(wants)) {
			committees.set(committeeId, held.committee?.abbreviation ?? '');
		}
	}
	return committees;
}

/** How many of the papers wait, and how many of them are new since the last summary. */
function counted({
	waiting,
	since,
	until
}: {
	waiting: readonly WaitingPaper[];
	since: Date | null;
	until: Date;
}) {
	// new: handed in after the last summary, up to this one's time; what came while it was put
	// together is the next one's news
	const fresh = waiting.filter(
		(paper) => (since === null || paper.handedInAt > since) && paper.handedInAt <= until
	);
	return { waiting: waiting.length, fresh: fresh.length };
}

/**
 * The papers waiting in the member's committees (a line per committee), then those of the agenda
 * items they follow elsewhere (a line per agenda item): each paper once.
 */
function paperEntries({
	member,
	papers,
	since,
	until,
	wants
}: {
	member: DigestMember;
	papers: readonly WaitingPaper[];
	since: Date | null;
	until: Date;
	wants: Wants;
}): DigestEntry[] {
	const committees = paperCommittees({ member, wants });
	// a paper they reviewed that changed has its own line (`reviewedPapers`)
	const changed = new Set((member.changedReviewedPapers ?? []).map((paper) => paper.paperId));
	const listed = papers.filter((paper) => !changed.has(paper.paperId));
	const ofCommittees = [...committees].flatMap(
		([committeeId, committeeAbbreviation]): DigestEntry[] => {
			const waiting = listed.filter((paper) => paper.committeeId === committeeId);
			if (waiting.length === 0) return [];
			return [{ kind: 'papers', committeeAbbreviation, ...counted({ waiting, since, until }) }];
		}
	);
	const ofAgendaItems = (member.followedAgendaItems ?? [])
		.filter((item) => !committees.has(item.committeeId))
		.flatMap((item): DigestEntry[] => {
			const waiting = listed.filter((paper) => paper.agendaItemId === item.agendaItemId);
			if (waiting.length === 0) return [];
			return [
				{
					kind: 'agendaItemPapers',
					agendaItemTitle: item.title,
					committeeAbbreviation: item.committeeAbbreviation,
					...counted({ waiting, since, until })
				}
			];
		});
	return [...ofCommittees, ...ofAgendaItems];
}

/**
 * The lines of a member's summary in one conference, in the order the settings list the topics:
 * inboxes, groups, papers (waiting for a review, and how many of them were handed in since the
 * last summary), the papers they reviewed that changed since, open reports.
 */
export function digestEntriesOf({
	member,
	preferences,
	inboxes,
	groups,
	papers,
	openReports,
	since,
	until
}: {
	member: DigestMember;
	preferences: readonly StoredPreference[];
	inboxes: readonly InboxCount[];
	groups: readonly GroupCount[];
	papers: readonly WaitingPaper[];
	openReports: number;
	/** The last summary; papers handed in after it, up to `until` (this one's time), are new. */
	since: Date | null;
	until: Date;
}): DigestEntry[] {
	const wants: Wants = (key) =>
		wantsNotification({ preferences, key, channel: 'DIGEST', mailByDefault: true });
	const reports =
		openReports > 0 &&
		hearsOfReports(member) &&
		wants({ topic: 'CHAT_REPORT', teamFunctionId: null });
	const changed = member.changedReviewedPapers ?? [];
	return [
		...inboxEntries({ member, inboxes, wants }),
		...groupEntries({ member, groups, wants }),
		...paperEntries({ member, papers, since, until, wants }),
		...(changed.length > 0 ? [{ kind: 'reviewedPapers' as const, papers: changed }] : []),
		...(reports ? [{ kind: 'reports' as const, open: openReports }] : [])
	];
}

/** One conference of a summary. */
export interface DigestSection {
	conferenceId: string;
	conferenceTitle: string;
	entries: DigestEntry[];
}

/** A line of the summary, in the locale it is rendered in. */
export function digestLine(entry: DigestEntry): string {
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
		case 'agendaItemPapers':
			return m.digestLineAgendaItemPapers({
				agendaItem: entry.agendaItemTitle,
				committee: entry.committeeAbbreviation,
				waiting: entry.waiting,
				fresh: entry.fresh
			});
		case 'reviewedPapers':
			return m.digestLineReviewedPapers({ changed: entry.papers.length });
		case 'reports':
			return m.digestLineReports({ open: entry.open });
	}
}

/**
 * Which way each section of a summary goes on Slack: per workspace the sections of its
 * conferences, in their order, and those of conferences without one (`unreachable`).
 */
export function slackRoutes<W extends { id: string }>({
	sections,
	workspaceOf
}: {
	sections: readonly DigestSection[];
	workspaceOf: (conferenceId: string) => W | undefined;
}) {
	const byWorkspace = new Map<string, { workspace: W; sections: DigestSection[] }>();
	const unreachable: DigestSection[] = [];
	for (const section of sections) {
		const workspace = workspaceOf(section.conferenceId);
		if (!workspace) {
			unreachable.push(section);
			continue;
		}
		const route = byWorkspace.get(workspace.id) ?? { workspace, sections: [] };
		route.sections.push(section);
		byWorkspace.set(workspace.id, route);
	}
	return { byWorkspace: [...byWorkspace.values()], unreachable };
}

/**
 * The sections a summary sends by mail, in the order of the conferences: all of them when the
 * member wants it by mail, else those Slack could not carry.
 */
export const sectionsByMail = ({
	sections,
	byMail,
	missed
}: {
	sections: readonly DigestSection[];
	byMail: boolean;
	missed: readonly DigestSection[];
}) => (byMail ? [...sections] : sections.filter((section) => missed.includes(section)));

/** The users whose summary is due at `now`, with their memberships and schedule. */
export function dueDigests<
	M,
	S extends Pick<NotificationScheduleSettings, 'digestIntervalDays' | 'digestHour'> & {
		lastDigestAt: Date | null;
	}
>({
	byUser,
	schedules,
	now
}: {
	byUser: ReadonlyMap<string, M[]>;
	schedules: ReadonlyMap<string, S>;
	now: Date;
}) {
	return [...byUser].flatMap(([userId, memberships]) => {
		const schedule = schedules.get(userId);
		return schedule && digestDue({ schedule, lastDigestAt: schedule.lastDigestAt, now })
			? [{ userId, memberships, schedule }]
			: [];
	});
}

/** A conference's page for its team. */
export const teamPage = ({ origin, conferenceId }: { origin: string; conferenceId: string }) =>
	`${origin}/dashboard/${conferenceId}`;

/** Where a team member chooses what the summary holds, when it comes and how. */
export const notificationSettingsPage = (origin: string) => `${origin}/my-account/notifications`;

/** Where a paper opens. */
const paperUrl = ({
	origin,
	conferenceId,
	paperId
}: {
	origin: string;
	conferenceId: string;
	paperId: string;
}) => `${origin}/dashboard/${conferenceId}/paperhub/${paperId}`;

/** How many of the papers the member reviewed a summary lists; the section has the rest. */
export const DIGEST_REVIEWED_PAPERS_LISTED = 20;

/** The listed papers of an entry and how many more the section holds. */
const listedPapers = (papers: readonly ChangedReviewedPaper[]) => ({
	listed: papers.slice(0, DIGEST_REVIEWED_PAPERS_LISTED),
	more: Math.max(0, papers.length - DIGEST_REVIEWED_PAPERS_LISTED)
});

/**
 * The mail's list items of an entry: its line, and for the papers the member reviewed a linked
 * line leading to "Papers you reviewed" with a nested list of the papers, each linking to it. `prefix` leads the first
 * item (the conference, when the summary covers several).
 */
export function digestItems({
	entry,
	origin,
	conferenceId,
	prefix = ''
}: {
	entry: DigestEntry;
	origin: string;
	conferenceId: string;
	prefix?: string;
}): MailItem[] {
	const line = `${prefix}${digestLine(entry)}`;
	if (entry.kind !== 'reviewedPapers') return [line];
	const section = `${origin}${reviewedPapersPath(conferenceId)}`;
	const { listed, more } = listedPapers(entry.papers);
	return [
		{
			text: line,
			url: section,
			items: [
				...listed.map((paper) => ({
					text: paper.describe(),
					url: paperUrl({ origin, conferenceId, paperId: paper.paperId })
				})),
				...(more > 0 ? [{ text: m.digestMoreReviewedPapers({ count: more }), url: section }] : [])
			]
		}
	];
}

/** An entry's lines in the Slack message; the papers the member reviewed each link to theirs. */
const slackEntryLines = ({
	entry,
	origin,
	conferenceId
}: {
	entry: DigestEntry;
	origin: string;
	conferenceId: string;
}) => {
	const line = slackEscape(digestLine(entry));
	if (entry.kind !== 'reviewedPapers') return [`• ${line}`];
	const section = `${origin}${reviewedPapersPath(conferenceId)}`;
	const { listed, more } = listedPapers(entry.papers);
	return [
		`• <${section}|${line}>`,
		...listed.map(
			(paper) =>
				`    ◦ <${paperUrl({ origin, conferenceId, paperId: paper.paperId })}|${paper.describe(slackEscape)}>`
		),
		...(more > 0
			? [`    ◦ <${section}|${slackEscape(m.digestMoreReviewedPapers({ count: more }))}>`]
			: [])
	];
};

/** The summary of some conferences as one Slack message. */
export const digestSlackText = ({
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
			...section.entries.flatMap((entry) =>
				slackEntryLines({ entry, origin, conferenceId: section.conferenceId })
			),
			`<${teamPage({ origin, conferenceId: section.conferenceId })}|${m.slackOpenConference()}>`
		]),
		'',
		m.slackDigestSettings({
			link: `<${notificationSettingsPage(origin)}|${m.slackDigestSettingsLink()}>`
		})
	].join('\n');
