import { z } from 'zod';
import {
	mayAskFor,
	NOTHING_WAITING,
	waitingItems,
	type WaitingAccess,
	type WaitingCounts
} from '#lib/data/teamWaiting';
import { EMAIL_GROUPS, isAlwaysSent } from '#lib/helpers/emailKinds';

/**
 * `team_todo`: what waits for the caller in a conference, as the team's overview shows it
 * (`#lib/data/teamWaiting`): the same counts, the same rule (nothing that is zero, nothing on a
 * page the caller may not open), the same order. The overview counts in the browser with a query
 * each; here one document asks for what the caller may open, built per call, so it never names a
 * field they cannot read. The inboxes (unread messages, reported chats) stay in the app: an
 * assistant does not read the messages area.
 */

/** Every kind the team sends, apart from those that go out where they happen (as the overview). */
const SENT_KINDS = EMAIL_GROUPS.flatMap((group) => group.kinds).filter(
	(kind) => !isAlwaysSent(kind)
);

const inConference = '{ conference: { id: { eq: $conferenceId } } }';
const takesPart = `{ OR: [{ delegationMemberships: ${inConference} }, { singleParticipant: ${inConference} }, { conferenceSupervisor: ${inConference} }] }`;

const idList = z.array(z.object({ id: z.string() }));
const documentTodoSchema = z.object({
	unclearGuardianSheets: z.number(),
	documentsInReview: z.number(),
	failedDocumentPdfs: z.number()
});
const documentTodoFields =
	'documentTodo(conferenceId: $conferenceId) { unclearGuardianSheets documentsInReview failedDocumentPdfs }';

/** What the overview counts, as root fields of one query, and how to read each count back. */
const SOURCES: {
	id: Exclude<keyof WaitingCounts, 'unreadMessages' | 'reportedChats'>;
	fields: string;
	count: (data: Record<string, unknown>) => number;
}[] = [
	{
		id: 'openDuplicates',
		fields: `openDuplicates: possibleDuplicates(where: { status: OPEN, OR: [{ user: ${takesPart} }, { candidate: ${takesPart} }] }) { id }`,
		count: (data) => idList.parse(data.openDuplicates).length
	},
	{
		id: 'schoolSuggestions',
		fields:
			'schoolSuggestions(where: { conferenceId: { eq: $conferenceId }, dismissed: { eq: false } }) { id }',
		count: (data) => idList.parse(data.schoolSuggestions).length
	},
	{
		id: 'possiblyLostPost',
		fields:
			'lostPost: getConferenceStatistics(conferenceId: $conferenceId) { postalShipments { possiblyLost } }',
		count: (data) =>
			z.object({ postalShipments: z.object({ possiblyLost: z.number() }) }).parse(data.lostPost)
				.postalShipments.possiblyLost
	},
	{
		id: 'unclearGuardianSheets',
		fields: documentTodoFields,
		count: (data) => documentTodoSchema.parse(data.documentTodo).unclearGuardianSheets
	},
	{
		id: 'documentsInReview',
		fields: documentTodoFields,
		count: (data) => documentTodoSchema.parse(data.documentTodo).documentsInReview
	},
	{
		id: 'failedDocumentPdfs',
		fields: documentTodoFields,
		count: (data) => documentTodoSchema.parse(data.documentTodo).failedDocumentPdfs
	},
	{
		id: 'waitingList',
		fields:
			'waitingList: waitingListEntriesCount(where: { conferenceId: { eq: $conferenceId }, assignedAt: { isNull: true }, hidden: { eq: false } })',
		count: (data) => z.number().parse(data.waitingList)
	},
	{
		id: 'failedEmails',
		fields:
			'failedEmails: emailLogs(where: { conferenceId: { eq: $conferenceId }, status: FAILED }) { id }',
		count: (data) => idList.parse(data.failedEmails).length
	},
	{
		id: 'openEmails',
		fields: `openEmails: openEmailCounts(conferenceId: $conferenceId, kinds: [${SENT_KINDS.join(', ')}]) { kind open } automaticEmails: conferenceEmailSettings(where: { conferenceId: { eq: $conferenceId }, enabled: { eq: true } }) { kind }`,
		count: (data) => {
			// the job sends the kinds switched to automatic on its own
			const automatic = new Set(
				z
					.array(z.object({ kind: z.string() }))
					.parse(data.automaticEmails)
					.map((setting) => setting.kind)
			);
			return z
				.array(z.object({ kind: z.string(), open: z.number() }))
				.parse(data.openEmails)
				.filter((open) => !automatic.has(open.kind))
				.reduce((total, open) => total + open.open, 0);
		}
	},
	{
		id: 'draftAnnouncements',
		fields:
			'draftAnnouncements: announcements(where: { conferenceId: { eq: $conferenceId }, status: DRAFT }) { id }',
		count: (data) => idList.parse(data.draftAnnouncements).length
	},
	{
		id: 'papersAwaitingReview',
		fields:
			'submittedPapers: papersCount(where: { conference: { id: { eq: $conferenceId } }, status: SUBMITTED }) revisedPapers: papersCount(where: { conference: { id: { eq: $conferenceId } }, status: REVISED })',
		count: (data) => z.number().parse(data.submittedPapers) + z.number().parse(data.revisedPapers)
	},
	{
		id: 'reviewHelpNeeded',
		fields:
			'reviewHelpNeeded: committeeAgendaItems(where: { committee: { conferenceId: { eq: $conferenceId } }, reviewHelpStatus: HELP_NEEDED }) { id }',
		count: (data) => idList.parse(data.reviewHelpNeeded).length
	}
];

/** The sources the caller may ask for: those on pages they may open. */
function sourcesFor(access: WaitingAccess) {
	return SOURCES.filter((source) => mayAskFor({ id: source.id, access }));
}

/** The query for what the caller may open; undefined when that is nothing. */
export function teamTodoQuery(access: WaitingAccess) {
	const sources = sourcesFor(access);
	if (sources.length === 0) return undefined;
	return `query McpTeamTodo($conferenceId: ID!) {
	${sources.map((source) => source.fields).join('\n\t')}
}`;
}

/** The overview's counts from the query's answer; zero for what was not asked. */
export function teamTodoCounts({
	data,
	access
}: {
	/** The query's answer; nothing when there was nothing to ask. */
	data: unknown;
	access: WaitingAccess;
}): WaitingCounts {
	const record = z.record(z.string(), z.unknown()).parse(data ?? {});
	const counts = { ...NOTHING_WAITING };
	for (const source of sourcesFor(access)) counts[source.id] = source.count(record);
	return counts;
}

/**
 * What waits, as the overview lists it: one entry per thing to do with its count, a label, and
 * the page where it is done (`url` there, made by `pageUrl`).
 */
export function teamTodo({
	counts,
	access,
	pageUrl
}: {
	counts: WaitingCounts;
	access: WaitingAccess;
	pageUrl: (path: string) => string;
}) {
	const items = waitingItems({ counts, access });
	return {
		waiting: items.map((item) => ({
			id: item.id,
			count: item.count,
			label: item.label,
			page: item.route.id,
			url: pageUrl(item.query ? `${item.route.path}?${item.query}` : item.route.path)
		})),
		note:
			items.length === 0
				? 'Nothing waits on the pages you may open.'
				: 'Unread messages and reported chats are not counted here: they stay in the app (messages).'
	};
}
