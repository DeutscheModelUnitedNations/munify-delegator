import { z } from 'zod';
import type { AppLinks } from './appLinks';

/**
 * `paper_queue`: the papers waiting for a review, oldest first, for whoever reviews papers. It
 * reads what the paper hub reads (`findPapersGroupedByCommittee`, `findIntroductionPapers`), so
 * the read ability decides which papers come back, and the caller's own review drafts
 * (`myPaperReviewDrafts`), so an assistant sees what it or the reviewer already started, and the
 * other reviewers' (`reviewDraftsInProgress`), so it does not start on a paper somebody else is
 * reviewing. Those name nobody.
 */

const PAPER_FIELDS = `
	id type status firstSubmittedAt
	delegation { id assignedRole { kind name nation { alpha3Code } } }
	versions { version createdAt reviews { id createdAt statusAfter noReviewReason } }`;

export const PAPER_QUEUE_QUERY = `
query McpPaperQueue($conferenceId: ID!) {
	findPapersGroupedByCommittee(conferenceId: $conferenceId) {
		committee { id abbreviation }
		agendaItems {
			agendaItem { id title reviewHelpStatus }
			papers { ${PAPER_FIELDS} }
		}
	}
	findIntroductionPapers(conferenceId: $conferenceId) { ${PAPER_FIELDS} }
	myPaperReviewDrafts(conferenceId: $conferenceId) { paperId updatedAt lastEditedVia }
	reviewDraftsInProgress(conferenceId: $conferenceId) { paperId startedAt lastChangedAt }
}`;

const PAPER_STATUSES = [
	'SUBMITTED',
	'CHANGES_REQUESTED',
	'ACCEPTED',
	'DRAFT',
	'REVISED',
	'NOT_REVIEWED'
] as const;
const PAPER_TYPES = ['POSITION_PAPER', 'WORKING_PAPER', 'INTRODUCTION_PAPER'] as const;

/** The statuses that wait for a review: a first submission and a resubmission after one. */
const WAITING_STATUSES: readonly PaperStatus[] = ['SUBMITTED', 'REVISED'];

type PaperStatus = (typeof PAPER_STATUSES)[number];

/** A `DateTime` as executing the schema answers it, as an ISO string. */
const dateTime = z
	.union([z.string(), z.date()])
	.transform((value) => (typeof value === 'string' ? value : value.toISOString()));

/** A paper's delegation and the role it holds, as the paper tools read them. */
export const paperDelegationSchema = z.object({
	id: z.string(),
	assignedRole: z
		.object({
			kind: z.string(),
			name: z.string().nullable(),
			nation: z.object({ alpha3Code: z.string() }).nullable()
		})
		.nullable()
});

const paperSchema = z.object({
	id: z.string(),
	type: z.enum(PAPER_TYPES),
	status: z.enum(PAPER_STATUSES),
	firstSubmittedAt: dateTime.nullable(),
	delegation: paperDelegationSchema,
	versions: z.array(
		z.object({
			version: z.number(),
			createdAt: dateTime,
			reviews: z.array(
				z.object({
					id: z.string(),
					createdAt: dateTime,
					// nullable in the schema: a review without one must not break the queue
					statusAfter: z.enum(PAPER_STATUSES).nullable(),
					/** Why a review sent the paper back without feedback (`NOT_REVIEWED`). */
					noReviewReason: z.string().nullish()
				})
			)
		})
	)
});

export const paperQueueDataSchema = z.object({
	findPapersGroupedByCommittee: z.array(
		z.object({
			committee: z.object({ id: z.string(), abbreviation: z.string() }),
			agendaItems: z.array(
				z.object({
					agendaItem: z.object({
						id: z.string(),
						title: z.string(),
						reviewHelpStatus: z.string()
					}),
					papers: z.array(paperSchema)
				})
			)
		})
	),
	findIntroductionPapers: z.array(paperSchema),
	myPaperReviewDrafts: z.array(
		z.object({ paperId: z.string(), updatedAt: dateTime, lastEditedVia: z.string() })
	),
	reviewDraftsInProgress: z.array(
		z.object({ paperId: z.string(), startedAt: dateTime, lastChangedAt: dateTime })
	)
});

type PaperQueueData = z.infer<typeof paperQueueDataSchema>;
type Paper = z.infer<typeof paperSchema>;

export const paperQueueFilterSchema = z
	.object({
		committeeId: z.string().optional().describe('Only papers of this committee.'),
		agendaItemId: z.string().optional().describe('Only papers on this agenda item.'),
		type: z.enum(PAPER_TYPES).optional(),
		status: z
			.array(z.enum(PAPER_STATUSES))
			.min(1)
			.optional()
			.describe('The statuses to list; by default those waiting for a review: SUBMITTED, REVISED.'),
		role: z
			.string()
			.optional()
			.describe("Only papers of this role: a nation's alpha-3 code (KEN) or a role's name."),
		withoutMyDraft: z
			.boolean()
			.optional()
			.describe('Leave out papers you already have a review draft of.'),
		withoutOthersDrafts: z
			.boolean()
			.optional()
			.describe('Leave out papers another reviewer is already working on (has a draft of).')
	})
	.describe('Narrows the list; every condition given must hold.');

export type PaperQueueFilter = z.infer<typeof paperQueueFilterSchema>;

/** A paper with where it belongs, as the queue reads it. */
interface PlacedPaper {
	paper: Paper;
	committee: { id: string; abbreviation: string } | null;
	agendaItem: { id: string; title: string; reviewHelpStatus: string } | null;
}

function placedPapers(data: PaperQueueData): PlacedPaper[] {
	return [
		...data.findPapersGroupedByCommittee.flatMap(({ committee, agendaItems }) =>
			agendaItems.flatMap(({ agendaItem, papers }) =>
				papers.map((paper) => ({ paper, committee, agendaItem }))
			)
		),
		...data.findIntroductionPapers.map((paper) => ({ paper, committee: null, agendaItem: null }))
	];
}

/** The latest version: the one a review answers. */
function latestVersion(paper: Paper) {
	return paper.versions.reduce<Paper['versions'][number] | undefined>(
		(latest, version) => (!latest || version.version > latest.version ? version : latest),
		undefined
	);
}

/** What a paper's role goes by: a nation's alpha-3 code, else its name. */
export function roleLabel(paper: { delegation: z.infer<typeof paperDelegationSchema> }) {
	const role = paper.delegation.assignedRole;
	return role?.nation?.alpha3Code ?? role?.name ?? null;
}

function matchesFilter({
	placed,
	filter,
	excluded
}: {
	placed: PlacedPaper;
	filter: PaperQueueFilter;
	/** Papers a draft filter leaves out (`excludedByDrafts`). */
	excluded: ReadonlySet<string>;
}) {
	const { paper } = placed;
	const statuses = filter.status ?? WAITING_STATUSES;
	const role = roleLabel(paper);
	const conditions = [
		statuses.includes(paper.status),
		!filter.committeeId || placed.committee?.id === filter.committeeId,
		!filter.agendaItemId || placed.agendaItem?.id === filter.agendaItemId,
		!filter.type || paper.type === filter.type,
		!filter.role || role?.toLowerCase() === filter.role.toLowerCase(),
		!excluded.has(paper.id)
	];
	return conditions.every(Boolean);
}

/** The papers the draft filters leave out: with the caller's draft, with another reviewer's. */
function excludedByDrafts({
	filter,
	drafted,
	draftedByOthers
}: {
	filter: PaperQueueFilter;
	drafted: ReadonlySet<string>;
	draftedByOthers: ReadonlySet<string>;
}) {
	const mine = filter.withoutMyDraft ? [...drafted] : [];
	const others = filter.withoutOthersDrafts ? [...draftedByOthers] : [];
	return new Set([...mine, ...others]);
}

/**
 * The paper's latest review: the version it answered, when, and the status it gave (with the
 * reason for `NOT_REVIEWED`). A paper waiting with one is a resubmission, unless that review gave
 * no feedback: then it is handed in anew; read what the reviews said with `paper_reviews`.
 */
function lastReview(paper: Paper) {
	const reviews = paper.versions.flatMap((version) =>
		version.reviews.map((review) => ({
			version: version.version,
			reviewedAt: review.createdAt,
			statusAfter: review.statusAfter,
			noReviewReason: review.noReviewReason ?? null
		}))
	);
	return reviews.reduce<(typeof reviews)[number] | null>(
		(latest, review) => (!latest || review.reviewedAt > latest.reviewedAt ? review : latest),
		null
	);
}

/** When a paper started waiting: its latest version, else its first submission. */
function waitingSince(paper: Paper) {
	return latestVersion(paper)?.createdAt ?? paper.firstSubmittedAt;
}

/** Counts per key, keys in first-seen order. */
function tally<T>({ items, of }: { items: readonly T[]; of: (item: T) => string }) {
	const counts: Record<string, number> = {};
	for (const item of items) counts[of(item)] = (counts[of(item)] ?? 0) + 1;
	return counts;
}

/**
 * The papers matching `filter` (by default those waiting for a review), the longest waiting first,
 * a page of them with their committee, agenda item, role, version, reviews so far, the caller's
 * draft, the other reviewers' drafts (since when, to the hour; nobody named) and a link; and a summary of the conference's papers by status and of the waiting ones by
 * committee.
 */
export function paperQueue({
	data,
	filter,
	offset,
	limit,
	links
}: {
	data: PaperQueueData;
	filter: PaperQueueFilter;
	offset: number;
	limit: number;
	links?: AppLinks;
}) {
	const all = placedPapers(data);
	const drafts = new Map(data.myPaperReviewDrafts.map((draft) => [draft.paperId, draft]));
	const drafted = new Set(drafts.keys());
	const othersDrafts = Map.groupBy(data.reviewDraftsInProgress, (draft) => draft.paperId);
	const draftedByOthers = new Set(othersDrafts.keys());
	const excluded = excludedByDrafts({ filter, drafted, draftedByOthers });
	const selected = all
		.filter((placed) => matchesFilter({ placed, filter, excluded }))
		.sort((a, b) => (waitingSince(a.paper) ?? '').localeCompare(waitingSince(b.paper) ?? ''));
	const waiting = all.filter((placed) => WAITING_STATUSES.includes(placed.paper.status));
	return {
		summary: {
			papers: all.length,
			byStatus: tally({ items: all, of: (placed) => placed.paper.status }),
			waitingByCommittee: tally({
				items: waiting,
				of: (placed) => placed.committee?.abbreviation ?? 'introduction papers'
			}),
			myDrafts: drafts.size,
			inProgressByOthers: draftedByOthers.size
		},
		matching: selected.length,
		offset,
		papers: selected.slice(offset, offset + limit).map(({ paper, committee, agendaItem }) => {
			const latest = latestVersion(paper);
			const reviews = paper.versions.reduce((sum, version) => sum + version.reviews.length, 0);
			const draft = drafts.get(paper.id);
			return {
				paperId: paper.id,
				url: links?.paper(paper.id),
				type: paper.type,
				status: paper.status,
				committee,
				agendaItem,
				role: roleLabel(paper),
				delegationId: paper.delegation.id,
				version: latest?.version ?? null,
				waitingSince: waitingSince(paper),
				reviews,
				firstReview: reviews === 0,
				lastReview: lastReview(paper),
				myDraft: draft ? { updatedAt: draft.updatedAt, lastEditedVia: draft.lastEditedVia } : null,
				othersWorkingOnIt: (othersDrafts.get(paper.id) ?? []).map(
					({ startedAt, lastChangedAt }) => ({ startedAt, lastChangedAt })
				)
			};
		})
	};
}
