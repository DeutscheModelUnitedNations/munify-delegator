import { z } from 'zod';
import { type Transaction, db, schema } from '#api/db/db';
import codenmz from '#lib/helpers/codenamize';
import { m } from '#lib/paraglide/messages';
import { assertFindFirstExists, assertFirstEntryExists } from '@m1212e/rumble';
import { sql, type InferSelectModel } from 'drizzle-orm';
import { whereRows } from '#api/db/whereRows';
import { apiError } from '#api/services/errors';
import {
	paperPubsub,
	paperReviewDraftPubsub,
	paperReviewPubsub,
	paperVersionPubsub
} from '#api/pubsub';
import { jsonDocument } from '#api/services/argSchemas';
import { announcePaperChange, announcePaperSubmission } from './paperSubmissionNotice';

type PaperStatus = (typeof schema.paper.$inferSelect)['status'];
type PaperContent = (typeof schema.paperVersion.$inferInsert)['content'];

/**
 * The statuses an author saves a paper with. ACCEPTED and CHANGES_REQUESTED are verdicts, which
 * only reviews hand out; REVISED is normalised (`paperSubmissionChanges`).
 */
export const authorStatusSchema = z.enum(['DRAFT', 'SUBMITTED', 'REVISED'], {
	error: () => m.paperStatusOnlyThroughReview()
});
export type AuthorStatus = z.output<typeof authorStatusSchema>;

/**
 * The document a paper version, a review or a reviewer snippet holds: a TipTap document or a
 * resolution, always stored as the JSON object itself. A client sending it as a JSON string gets it
 * parsed, never stored as a string, which the editor would show as raw JSON text.
 */
export const editorDocumentSchema = jsonDocument({
	schema: z.union([z.record(z.string(), z.unknown()), z.array(z.unknown())]),
	malformed: () => m.paperDocumentMalformed(),
	invalid: (details) => m.paperDocumentInvalid({ details })
});

/** A new paper is a draft or goes straight out; REVISED answers a review, and it has had none. */
export const newPaperStatusSchema = z.enum(['DRAFT', 'SUBMITTED'], {
	error: () => m.paperNewDraftOrSubmission()
});

/**
 * What an update of a paper writes besides its content.
 *
 * A status left out keeps the paper's (a reviewer's edit of the text always does). A resubmission
 * of an already-reviewed paper counts as REVISED, not SUBMITTED - and a client asking for REVISED
 * directly is normalised to SUBMITTED first, so this rule is the only thing that can produce
 * REVISED. A paper whose last review sent it back without feedback (`NOT_REVIEWED`) gets no
 * REVISED, also after a draft save in between: handing it in again is a new submission. The first save that leaves the paper anything but a draft marks it as
 * submitted.
 */
export function paperSubmissionChanges({
	paper,
	requestedStatus,
	now
}: {
	paper: {
		status: PaperStatus;
		firstSubmittedAt: Date | null;
		versions: { reviews: { createdAt: Date; statusAfter: PaperStatus | null }[] }[];
	};
	requestedStatus: AuthorStatus | null | undefined;
	now: Date;
}): { status: PaperStatus; firstSubmittedAt: Date | undefined } {
	// The newest review decides, not the paper's status: saving a draft in between hides it
	const lastReview = paper.versions
		.flatMap((version) => version.reviews)
		.toSorted((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
		.at(0);
	const answersReview = lastReview !== undefined && lastReview.statusAfter !== 'NOT_REVIEWED';
	const normalised = requestedStatus === 'REVISED' ? 'SUBMITTED' : requestedStatus;
	const status =
		normalised === 'SUBMITTED' && answersReview ? 'REVISED' : (normalised ?? paper.status);
	const isFirstSubmission = paper.firstSubmittedAt === null && status !== 'DRAFT';

	return { status, firstSubmittedAt: isFirstSubmission ? now : undefined };
}

/**
 * Whether a save hands a version in: the author submitting (a first submission, or a resubmission
 * after a review, which is REVISED). A draft, or a reviewer's edit keeping the status, does not.
 */
export const handsVersionIn = (requestedStatus: AuthorStatus | null | undefined) =>
	requestedStatus === 'SUBMITTED' || requestedStatus === 'REVISED';

type NewPaper = {
	/** The author's part in the conference, which `assertCanCreatePaper` found. */
	authorParticipantId: string;
	delegationId: string;
	agendaItemId?: string | null;
	type: (typeof schema.paper.$inferSelect)['type'];
	content: PaperContent;
	status: z.output<typeof newPaperStatusSchema>;
};

/** The rows of a new paper: the paper (stamped as submitted if it goes straight out) and its first version. */
export function newPaperRows({ args, now }: { args: NewPaper; now: Date }) {
	return {
		paper: {
			authorParticipantId: args.authorParticipantId,
			delegationId: args.delegationId,
			agendaItemId: args.agendaItemId ?? undefined,
			type: args.type,
			status: args.status,
			firstSubmittedAt: args.status === 'SUBMITTED' ? now : undefined
		},
		// The content lives on versions, never on the paper row itself.
		version: { content: args.content, status: args.status, version: 1 }
	};
}

/** Refuses (CONFLICT) unless the conference takes papers. */
async function assertPaperSubmissionOpen({
	tx,
	conferenceId
}: {
	tx: Transaction;
	conferenceId: string;
}) {
	const conference = await tx.query.conference
		.findFirst({ where: { id: conferenceId }, columns: { isOpenPaperSubmission: true } })
		.then(assertFindFirstExists);
	if (!conference.isOpenPaperSubmission) {
		throw apiError({ code: 'CONFLICT', message: m.paperSubmissionClosed() });
	}
}

/**
 * Writes a new paper in the conference together with its first version, unless the conference
 * takes no papers (CONFLICT). Returns its id. A paper going straight out is told to its committee
 * (`announcePaperSubmission`); `origin` is where the links in that point.
 */
export async function createPaper({
	conferenceId,
	paper: newPaper,
	origin
}: {
	conferenceId: string;
	paper: NewPaper;
	origin: string;
}) {
	const { paperId, versionId } = await db.transaction(async (tx) => {
		await assertPaperSubmissionOpen({ tx, conferenceId });

		const rows = newPaperRows({ args: newPaper, now: new Date() });
		const { id } = await tx
			.insert(schema.paper)
			.values(rows.paper)
			.returning({ id: schema.paper.id })
			.then(assertFirstEntryExists);

		const version = await tx
			.insert(schema.paperVersion)
			.values({ ...rows.version, paperId: id })
			.returning({ id: schema.paperVersion.id })
			.then(assertFirstEntryExists);

		return { paperId: id, versionId: version.id };
	});
	paperPubsub.created();
	paperVersionPubsub.created();
	if (handsVersionIn(newPaper.status)) {
		announcePaperSubmission({ versionId, origin });
	}
	return paperId;
}

/**
 * Saves a new version of the paper rather than editing the previous one, unless its conference
 * takes no papers any more (CONFLICT). A status left out keeps the paper's. A version the author
 * hands in is told to the paper's committee (`announcePaperSubmission`), with links to `origin`.
 * `editedByUserId` names the team member saving someone else's paper; the version is marked as
 * theirs.
 */
export async function updatePaper({
	paperId,
	content,
	status: requestedStatus,
	editedByUserId,
	origin
}: {
	paperId: string;
	content: PaperContent;
	status: AuthorStatus | null | undefined;
	editedByUserId?: string;
	origin: string;
}) {
	const { versionId, conferenceId, wasSentBack } = await db.transaction(async (tx) => {
		const paper = await tx.query.paper
			.findFirst({
				where: { id: paperId },
				columns: { status: true, firstSubmittedAt: true },
				with: {
					versions: {
						columns: { id: true },
						with: { reviews: { columns: { createdAt: true, statusAfter: true } } }
					},
					delegation: { columns: { conferenceId: true } }
				}
			})
			.then(assertFindFirstExists);

		await assertPaperSubmissionOpen({ tx, conferenceId: paper.delegation.conferenceId });

		const { status, firstSubmittedAt } = paperSubmissionChanges({
			paper,
			requestedStatus,
			now: new Date()
		});

		await tx
			.update(schema.paper)
			.set({ status, firstSubmittedAt, updatedAt: new Date() })
			.where(whereRows({ table: schema.paper, filter: { id: paperId } }));

		const version = await tx
			.insert(schema.paperVersion)
			.values({
				paperId,
				content,
				status,
				version: paper.versions.length + 1,
				editedByTeam: editedByUserId !== undefined,
				editedByUserId
			})
			.returning({ id: schema.paperVersion.id })
			.then(assertFirstEntryExists);
		return {
			versionId: version.id,
			conferenceId: paper.delegation.conferenceId,
			wasSentBack: paper.status === 'NOT_REVIEWED' && status !== 'NOT_REVIEWED'
		};
	});
	paperPubsub.updated(paperId);
	// A paper sent back without a review is out of other readers' lists; handed in again, it comes
	// back into them, which lists hear of as a row coming, not as an update.
	if (wasSentBack) paperPubsub.created();
	paperVersionPubsub.created();
	if (handsVersionIn(requestedStatus)) announcePaperSubmission({ versionId, origin });
	else if (editedByUserId !== undefined) announcePaperChange({ conferenceId, paperId, origin });
}

/**
 * Announces a deleted paper. Its versions, their reviews and the review drafts on it went with it
 * (cascade), so every one of those tables is announced, or a reviewer's open draft stays on screen.
 */
export function announcePaperRemoved() {
	paperPubsub.removed();
	paperVersionPubsub.removed();
	paperReviewPubsub.removed();
	paperReviewDraftPubsub.removed();
}

type CommitteeRow = InferSelectModel<typeof schema.committee>;
type AgendaItemRow = InferSelectModel<typeof schema.committeeAgendaItem>;
type PaperRow = InferSelectModel<typeof schema.paper>;

export type AgendaItemGroup = { agendaItem: AgendaItemRow; papers: PaperRow[] };
export type CommitteeGroup = { committee: CommitteeRow; agendaItems: AgendaItemGroup[] };

/**
 * Groups a conference's submitted papers by committee, then by agenda item.
 *
 * Papers without an agenda item are skipped - those are introduction papers, which have their
 * own query. Grouping happens in memory rather than in SQL because the result is a nested shape
 * rather than an aggregate.
 */
export function groupPapersByCommittee(
	papers: (PaperRow & {
		agendaItem: (AgendaItemRow & { committee: CommitteeRow | null }) | null;
	})[]
): CommitteeGroup[] {
	const byCommittee = new Map<
		string,
		{ committee: CommitteeRow; items: Map<string, AgendaItemGroup> }
	>();

	for (const paper of papers) {
		const agendaItem = paper.agendaItem;
		const committee = agendaItem?.committee;
		if (!agendaItem || !committee) continue;

		let committeeGroup = byCommittee.get(committee.id);
		if (!committeeGroup) {
			committeeGroup = { committee, items: new Map() };
			byCommittee.set(committee.id, committeeGroup);
		}

		let itemGroup = committeeGroup.items.get(agendaItem.id);
		if (!itemGroup) {
			itemGroup = { agendaItem, papers: [] };
			committeeGroup.items.set(agendaItem.id, itemGroup);
		}

		itemGroup.papers.push(paper);
	}

	return [...byCommittee.values()].map((group) => ({
		committee: group.committee,
		agendaItems: [...group.items.values()]
	}));
}

/**
 * Every review of the conference in the order they were written.
 *
 * The tiebreaker on `id` keeps the "who reviewed this paper first" attribution stable across
 * calls when two reviews share a timestamp.
 */
async function fetchConferenceReviews(conferenceId: string) {
	return db.query.paperReview.findMany({
		where: { paperVersion: { paper: { delegation: { conferenceId } } } },
		columns: { id: true, reviewerId: true, createdAt: true },
		with: { paperVersion: { columns: { paperId: true } } },
		orderBy: { createdAt: 'asc', id: 'asc' }
	});
}

/** Top ten reviewers of a conference, ranked by how often they got to a paper first. */
export async function reviewerLeaderboard({
	conferenceId,
	callerId
}: {
	conferenceId: string;
	callerId: string | undefined;
}) {
	const reviews = await fetchConferenceReviews(conferenceId);

	const paperFirstReviewer = new Map<string, string>();
	const reviewerStats = new Map<string, { first: number; total: number }>();

	for (const review of reviews) {
		const paperId = review.paperVersion.paperId;
		const reviewerId = review.reviewerId;

		const stats = reviewerStats.get(reviewerId) ?? { first: 0, total: 0 };
		reviewerStats.set(reviewerId, stats);
		stats.total++;

		if (!paperFirstReviewer.has(paperId)) {
			paperFirstReviewer.set(paperId, reviewerId);
			stats.first++;
		}
	}

	return [...reviewerStats.entries()]
		.map(([id, stats]) => ({
			anonymizedName: codenmz(id),
			firstReviews: stats.first,
			totalReviews: stats.total,
			isCurrentUser: id === callerId
		}))
		.sort((a, b) => b.firstReviews - a.firstReviews)
		.slice(0, 10);
}

/**
 * A reviewer's counts over a conference's reviews (in the order they were written): how many
 * papers they reviewed first, and how many of their reviews followed someone else's.
 */
export function reviewStatsFrom({
	reviews,
	callerId
}: {
	reviews: readonly { reviewerId: string; paperVersion: { paperId: string } }[];
	callerId: string;
}) {
	const paperFirstReviewer = new Map<string, string>();
	for (const review of reviews) {
		const paperId = review.paperVersion.paperId;
		if (!paperFirstReviewer.has(paperId)) paperFirstReviewer.set(paperId, review.reviewerId);
	}

	const totalReviews = reviews.filter((review) => review.reviewerId === callerId).length;
	const firstReviews = [...paperFirstReviewer.values()].filter((id) => id === callerId).length;

	return {
		firstReviews,
		followUpReviews: totalReviews - firstReviews,
		totalReviews
	};
}

/** The caller's own review counts within a conference. */
export async function reviewStatsOf({
	conferenceId,
	callerId
}: {
	conferenceId: string;
	callerId: string;
}) {
	return reviewStatsFrom({ reviews: await fetchConferenceReviews(conferenceId), callerId });
}

/**
 * Which of an agenda item's papers waiting for a review (least recently touched first) comes
 * next: one an AI assistant drafted the caller's review for, then a never-reviewed submission,
 * then a revision; the least recently touched within each.
 */
export function pickNextPaper({
	papers,
	assistantDraftPaperIds
}: {
	papers: readonly { id: string; status: PaperStatus }[];
	assistantDraftPaperIds: ReadonlySet<string>;
}): string | undefined {
	const rank = (paper: { id: string; status: PaperStatus }) =>
		assistantDraftPaperIds.has(paper.id) ? 0 : paper.status === 'SUBMITTED' ? 1 : 2;
	return papers.toSorted((a, b) => rank(a) - rank(b)).at(0)?.id;
}

/**
 * The id of the paper a reviewer should pick up next for an agenda item (`pickNextPaper`).
 * Refuses (NOT_FOUND) when none waits for a review.
 */
export async function nextPaperToReview({
	agendaItemId,
	reviewerId
}: {
	agendaItemId: string;
	reviewerId: string;
}) {
	const papers = await db.query.paper.findMany({
		where: { agendaItemId, status: { in: ['SUBMITTED', 'REVISED'] } },
		columns: { id: true, status: true },
		orderBy: { updatedAt: 'asc' }
	});
	const drafts = papers.length
		? await db.query.paperReviewDraft.findMany({
				where: { reviewerId, origin: 'MCP', paperId: { in: papers.map((paper) => paper.id) } },
				columns: { paperId: true }
			})
		: [];

	const next = pickNextPaper({
		papers,
		assistantDraftPaperIds: new Set(drafts.map((draft) => draft.paperId))
	});
	if (!next) throw apiError({ code: 'NOT_FOUND', message: m.paperNoneForAgendaItem() });
	return next;
}

/**
 * For each paper of `paperIds`: its conference and which of its author's conferences this is (1
 * for the first). The paper's own conference always counts; earlier ones (an earlier start) count
 * where the author held a seat, as a member of a seated delegation or a seated single participant
 * - registrations that never got one were no conference for them. A paper without an author has
 * no number. One query for all of them.
 */
export async function authorConferenceNumbers(
	paperIds: readonly string[]
): Promise<Map<string, { conferenceId: string; number: number | null }>> {
	if (paperIds.length === 0) return new Map();
	const rows = await db.execute(
		sql`select p.id as "paperId", d.conference_id as "conferenceId",
			case when author.id is null then null else 1 + (
				select count(*) from conference_participant earlier
				join conference c on c.id = earlier.conference_id
				where earlier.user_id = author.user_id
					and c.start_conference < here.start_conference
					and (
						exists (
							select 1 from delegation_member dm
							join delegation seated on seated.id = dm.delegation_id
							where dm.conference_participant_id = earlier.id
								and seated.assigned_role_id is not null
						)
						or exists (
							select 1 from single_participant sp
							where sp.conference_participant_id = earlier.id
								and sp.assigned_role_id is not null
						)
					)
			) end::int as "number"
		from paper p
		join delegation d on d.id = p.delegation_id
		join conference here on here.id = d.conference_id
		left join conference_participant author on author.id = p.author_participant_id
		where p.id = any(${sql.param([...paperIds])}::text[])`,
		'objects'
	);
	const numbers = new Map<string, { conferenceId: string; number: number | null }>();
	for (const { paperId, ...rest } of authorConferenceNumberRows.parse(rows))
		numbers.set(paperId, rest);
	return numbers;
}

const authorConferenceNumberRows = z.array(
	z.object({ paperId: z.string(), conferenceId: z.string(), number: z.number().nullable() })
);
