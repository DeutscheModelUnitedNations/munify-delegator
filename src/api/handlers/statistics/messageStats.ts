import type * as schema from '#api/db/schema/index';

/**
 * The statistics page's messages section, computed from the `statistics_message*` views (the
 * `statistics_messages` migration documents each one). Every figure counts only what participants
 * wrote, the hidden messages included; none names a person.
 *
 * The page is open to the whole team, so the breakdowns by inbox and by committee hide counts of
 * one to four (`maskCounts`): a small number there can point at the one person who wrote. The
 * totals per kind of chat, the timeline, the heatmap and the network stay exact.
 */

type MessagesRow = (typeof schema.statisticsMessages)['$inferSelect'];
type TimesRow = (typeof schema.statisticsMessageTimes)['$inferSelect'];
type ReachRow = (typeof schema.statisticsMessageReach)['$inferSelect'];
type ResponsesRow = (typeof schema.statisticsMessageResponses)['$inferSelect'];
type NetworkRow = (typeof schema.statisticsMessageNetwork)['$inferSelect'];
type ChatKind = MessagesRow['kind'];
type Inbox = NonNullable<MessagesRow['inbox']>;

/** Below this a count in a breakdown is withheld. */
export const SMALL_COUNT = 5;

/**
 * A count of a breakdown: `count` is null when it is withheld, `fewerThanFive` says why: it is
 * one to four, or (false) it is withheld so a small one beside it cannot be worked out.
 */
export interface MaskedCount {
	count: number | null;
	fewerThanFive: boolean;
}

/**
 * Withholds the counts of one to four of a breakdown, and one more where the rest would give a
 * withheld one away: with the total shown, a single withheld count is the total minus the others,
 * so the smallest other one goes too; with the total withheld, counts all shown would add up to
 * it, so the smallest goes. Zeros stay: nobody wrote, nobody to point at.
 */
export function maskCounts({
	counts,
	totalShown
}: {
	counts: number[];
	totalShown: boolean;
}): MaskedCount[] {
	const masked = counts.map((count): MaskedCount =>
		count > 0 && count < SMALL_COUNT
			? { count: null, fewerThanFive: true }
			: { count, fewerThanFive: false }
	);
	const withheld = masked.filter((entry) => entry.count === null).length;
	const needsAnother = totalShown ? withheld === 1 : withheld === 0;
	if (!needsAnother) return masked;

	let smallest = -1;
	for (const [index, entry] of masked.entries()) {
		if (entry.count === null || entry.count === 0) continue;
		if (smallest === -1 || entry.count < counts[smallest]) smallest = index;
	}
	if (smallest !== -1) masked[smallest] = { count: null, fewerThanFive: false };
	return masked;
}

const GROUP_KINDS = new Set<ChatKind>(['DELEGATION', 'COMMITTEE', 'ROLE']);

/** Participants' messages and chats with them, per kind of chat. */
function byKind<R extends { kind: ChatKind }>({
	rows,
	value
}: {
	rows: R[];
	value: (row: R) => number;
}) {
	const of = (kind: ChatKind) =>
		rows.reduce((sum, row) => (row.kind === kind ? sum + value(row) : sum), 0);
	const team = of('TEAM');
	const direct = of('DIRECT');
	const delegationGroups = of('DELEGATION');
	const committeeGroups = of('COMMITTEE');
	const roleGroups = of('ROLE');
	return {
		team,
		direct,
		delegationGroups,
		committeeGroups,
		roleGroups,
		total: team + direct + delegationGroups + committeeGroups + roleGroups
	};
}

/** The totals per kind of chat, exact. */
export function messageTotalsOf(rows: MessagesRow[]) {
	return {
		messages: byKind({ rows, value: (row) => row.messages }),
		chats: byKind({ rows, value: (row) => row.chats })
	};
}

const INBOXES = [
	'PARTICIPANT_CARE',
	'CHAIR',
	'CONSULTANT',
	'TRUSTED_PERSON',
	'ROLE_SUPPORT'
] as const satisfies readonly Inbox[];

function inboxCount({ rows, inbox }: { rows: MessagesRow[]; inbox: Inbox }) {
	return rows.reduce(
		(sum, row) => (row.kind === 'TEAM' && row.inbox === inbox ? sum + row.messages : sum),
		0
	);
}

/**
 * What participants wrote to each kind of team inbox, the trusted persons' together, with the
 * small counts withheld. The total to the team is shown (`messageTotalsOf`).
 */
export function messageInboxesOf(rows: MessagesRow[]) {
	const masked = maskCounts({
		counts: INBOXES.map((inbox) => inboxCount({ rows, inbox })),
		totalShown: true
	});
	const [participantCare, chairs, consultants, trustedPersons, roleSupport] = masked;
	return { participantCare, chairs, consultants, trustedPersons, roleSupport };
}

/**
 * What participants wrote to the chairs and the consultants of each committee, every committee of
 * the conference by abbreviation. Each column is masked against its inbox's figure in
 * `messageInboxesOf`, so neither gives the other's withheld counts away.
 */
export function messageCommitteeInboxesOf({
	rows,
	committees
}: {
	rows: MessagesRow[];
	committees: { id: string; name: string; abbreviation: string }[];
}) {
	const sorted = committees.toSorted((a, b) => a.abbreviation.localeCompare(b.abbreviation));
	const inboxes = messageInboxesOf(rows);
	const column = ({ inbox, totalShown }: { inbox: 'CHAIR' | 'CONSULTANT'; totalShown: boolean }) =>
		maskCounts({
			counts: sorted.map((committee) =>
				rows.reduce(
					(sum, row) =>
						row.kind === 'TEAM' && row.inbox === inbox && row.committeeId === committee.id
							? sum + row.messages
							: sum,
					0
				)
			),
			totalShown
		});
	const chairs = column({ inbox: 'CHAIR', totalShown: inboxes.chairs.count !== null });
	const consultants = column({
		inbox: 'CONSULTANT',
		totalShown: inboxes.consultants.count !== null
	});
	return sorted.map((committee, index) => ({
		committeeId: committee.id,
		name: committee.name,
		abbreviation: committee.abbreviation,
		chairs: chairs[index],
		consultants: consultants[index]
	}));
}

/**
 * Participants' messages per local day, to the team, between participants and in groups, from the
 * first day with a message to the last, without gaps. A day is a UTC midnight on the wire.
 */
export function messageTimelineOf(rows: TimesRow[]) {
	if (rows.length === 0) return [];
	const perDay = new Map<string, { team: number; direct: number; groups: number }>();
	for (const row of rows) {
		const day = perDay.get(row.day) ?? { team: 0, direct: 0, groups: 0 };
		if (row.kind === 'TEAM') day.team += row.messages;
		else if (row.kind === 'DIRECT') day.direct += row.messages;
		else if (GROUP_KINDS.has(row.kind)) day.groups += row.messages;
		perDay.set(row.day, day);
	}
	const days = [...perDay.keys()].sort();
	const cursor = new Date(`${days[0]}T00:00:00Z`);
	const end = new Date(`${days[days.length - 1]}T00:00:00Z`);
	const timeline: { date: Date; team: number; direct: number; groups: number }[] = [];
	while (cursor <= end) {
		const counts = perDay.get(cursor.toISOString().slice(0, 10)) ?? {
			team: 0,
			direct: 0,
			groups: 0
		};
		timeline.push({ date: new Date(cursor), ...counts });
		cursor.setUTCDate(cursor.getUTCDate() + 1);
	}
	return timeline;
}

/**
 * Participants' messages per weekday (1 Monday to 7 Sunday) and local hour, only the slots with
 * messages, by weekday and hour.
 */
export function messageHoursOf(rows: TimesRow[]) {
	const slots = new Map<string, { weekday: number; hour: number; messages: number }>();
	for (const row of rows) {
		// `day` is a calendar date: read at UTC midnight it is that very day
		const weekday = new Date(`${row.day}T00:00:00Z`).getUTCDay() || 7;
		const key = `${weekday}-${row.hour}`;
		const slot = slots.get(key) ?? { weekday, hour: row.hour, messages: 0 };
		slot.messages += row.messages;
		slots.set(key, slot);
	}
	return [...slots.values()].sort((a, b) => a.weekday - b.weekday || a.hour - b.hour);
}

/** How many of the seated participants wrote at least once, at all and per kind of chat. */
export function messageReachOf(rows: ReachRow[]) {
	const count = (predicate: (row: ReachRow) => boolean) =>
		rows.reduce((sum, row) => (predicate(row) ? sum + row.participants : sum), 0);
	return {
		seated: count(() => true),
		wroteAny: count(
			(row) =>
				row.wroteTeam ||
				row.wroteDirect ||
				row.wroteDelegationGroup ||
				row.wroteCommitteeGroup ||
				row.wroteRoleGroup
		),
		wroteTeam: count((row) => row.wroteTeam),
		wroteDirect: count((row) => row.wroteDirect),
		wroteDelegationGroup: count((row) => row.wroteDelegationGroup),
		wroteCommitteeGroup: count((row) => row.wroteCommitteeGroup),
		wroteRoleGroup: count((row) => row.wroteRoleGroup)
	};
}

/** How the team inboxes answer, over all of them; zeros before the first team chat. */
export function messageResponsesOf(rows: ResponsesRow[]) {
	const [row] = rows;
	return {
		answered: row?.answered ?? 0,
		unanswered: row?.unanswered ?? 0,
		medianMinutes: row?.medianSeconds == null ? null : Math.round(row.medianSeconds / 60),
		waiting: row?.waiting ?? 0,
		archived: row?.archived ?? 0
	};
}

type NodeKind = NetworkRow['fromKind'];

/** A node's key in the network: its kind and, for a committee or custom role, its id. */
export function networkNodeKey({ kind, id }: { kind: NodeKind; id: string | null }) {
	return kind === 'OTHER' || id === null ? 'OTHER' : `${kind}:${id}`;
}

/**
 * The direct messages between the seats of a conference as a directed graph: a node per committee
 * and custom role (and OTHER: seats without a committee, people without a seat any more) with
 * messages, an edge per writer's and reader's place, a loop where both are the same. Exact counts.
 */
export function messageNetworkOf({
	rows,
	committees,
	customRoles
}: {
	rows: NetworkRow[];
	committees: { id: string; name: string; abbreviation: string }[];
	customRoles: {
		id: string;
		name: string | null;
		abbreviation: string | null;
		icon: string | null;
	}[];
}) {
	const places = new Map<
		string,
		{
			key: string;
			kind: NodeKind;
			name: string | null;
			abbreviation: string | null;
			icon: string | null;
		}
	>();
	for (const committee of committees) {
		const key = networkNodeKey({ kind: 'COMMITTEE', id: committee.id });
		places.set(key, { key, kind: 'COMMITTEE', icon: null, ...committee });
	}
	for (const role of customRoles) {
		const key = networkNodeKey({ kind: 'ROLE', id: role.id });
		places.set(key, { key, kind: 'ROLE', ...role });
	}

	const edges = new Map<string, { from: string; to: string; messages: number }>();
	const used = new Map<string, NodeKind>();
	for (const row of rows) {
		const from = networkNodeKey({ kind: row.fromKind, id: row.fromId });
		const to = networkNodeKey({ kind: row.toKind, id: row.toId });
		const key = `${from}>${to}`;
		const edge = edges.get(key) ?? { from, to, messages: 0 };
		edge.messages += row.messages;
		edges.set(key, edge);
		used.set(from, row.fromKind).set(to, row.toKind);
	}

	const nodes = [...used].map(([key, kind]) => {
		const place = places.get(key);
		const sent = [...edges.values()].reduce(
			(sum, edge) => (edge.from === key ? sum + edge.messages : sum),
			0
		);
		const received = [...edges.values()].reduce(
			(sum, edge) => (edge.to === key ? sum + edge.messages : sum),
			0
		);
		return {
			key,
			kind,
			name: place?.name ?? null,
			abbreviation: place?.abbreviation ?? null,
			icon: place?.icon ?? null,
			sent,
			received
		};
	});
	return {
		nodes: nodes.sort(
			(a, b) =>
				a.kind.localeCompare(b.kind) ||
				(a.abbreviation ?? a.key).localeCompare(b.abbreviation ?? b.key)
		),
		edges: [...edges.values()].sort((a, b) => b.messages - a.messages)
	};
}
