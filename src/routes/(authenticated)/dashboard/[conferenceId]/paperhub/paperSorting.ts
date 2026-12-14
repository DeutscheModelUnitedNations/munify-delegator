import { SvelteMap } from 'svelte/reactivity';
import type { PaperstatusEnum, PapertypeEnum } from '#lib/api/rumbleClient/client';
import { splitRole, type ConferenceRoleKind } from '#lib/helpers/conferenceRole';
import { countsInPaperStatistics } from '#lib/helpers/paperStatistics';

export type PaperSortKey =
	'country' | 'type' | 'status' | 'createdAt' | 'updatedAt' | 'firstSubmittedAt';

export interface SortConfig {
	key: PaperSortKey;
	direction: 'asc' | 'desc';
}

/** The fields of a paper row that the paper tables sort by. */
export interface SortablePaper {
	type: PapertypeEnum;
	status: PaperstatusEnum;
	createdAt: Date | null;
	updatedAt: Date | null;
	firstSubmittedAt: Date | null;
	delegation: {
		assignedRole: {
			kind: ConferenceRoleKind;
			name: string | null;
			nation: { alpha3Code: string } | null;
		} | null;
	};
}

/** A date as a sortable number, with missing dates first. */
const timeOf = (date: Date | null) => (date ? new Date(date).getTime() : 0);

/** The value each column sorts by: the nation's code, else the non-state actor's name. */
const SORT_VALUES: Record<PaperSortKey, (paper: SortablePaper) => string | number> = {
	country: ({ delegation }) => {
		const { nation, nonStateActor } = splitRole(delegation.assignedRole);
		return nation?.alpha3Code || nonStateActor?.name || '';
	},
	type: (paper) => paper.type,
	status: (paper) => paper.status,
	createdAt: (paper) => timeOf(paper.createdAt),
	updatedAt: (paper) => timeOf(paper.updatedAt),
	firstSubmittedAt: (paper) => timeOf(paper.firstSubmittedAt)
};

const compareValues = (a: string | number, b: string | number) => (a < b ? -1 : a > b ? 1 : 0);

/** A sorted copy of `papers`; without a config the original order is kept. */
export function sortPapers<P extends SortablePaper>({
	papers,
	config
}: {
	papers: P[];
	config: SortConfig | null;
}): P[] {
	const result = [...papers];
	if (!config) return result;
	const sortValue = SORT_VALUES[config.key];
	const sign = config.direction === 'asc' ? 1 : -1;
	return result.sort((a, b) => sign * compareValues(sortValue(a), sortValue(b)));
}

/** Where each status stands in the reviewers' default order: what waits for a review first. */
const REVIEW_ORDER: Record<PaperstatusEnum, number> = {
	SUBMITTED: 0,
	REVISED: 1,
	CHANGES_REQUESTED: 2,
	ACCEPTED: 3,
	// sent back without a review: nothing to do until it is handed in again
	NOT_REVIEWED: 4,
	DRAFT: 5
};

/** The fields of a paper the reviewers' default order reads. */
export interface ReviewOrderPaper {
	status: PaperstatusEnum;
	firstSubmittedAt: Date | null;
	versions: { createdAt: Date; status: PaperstatusEnum; editedByTeam: boolean }[];
}

/**
 * When the author last handed the paper in: the newest version of theirs that is no draft (a
 * review overwrites a version's status with its verdict, which is no draft either). A team
 * member's edit is no submission. Falls back to the first submission.
 */
export function lastSubmittedAt(paper: ReviewOrderPaper): Date | null {
	const submitted = paper.versions
		.filter((version) => version.status !== 'DRAFT' && !version.editedByTeam)
		.map((version) => timeOf(version.createdAt));
	return submitted.length > 0 ? new Date(Math.max(...submitted)) : paper.firstSubmittedAt;
}

/**
 * The reviewers' default order: submitted papers first, then revised ones, those waiting for
 * changes, and accepted ones; within a status, the one handed in longest ago first.
 */
export function sortPapersForReview<P extends ReviewOrderPaper>(papers: P[]): P[] {
	const keyed = papers.map((paper) => ({ paper, submitted: timeOf(lastSubmittedAt(paper)) }));
	keyed.sort(
		(a, b) =>
			REVIEW_ORDER[a.paper.status] - REVIEW_ORDER[b.paper.status] || a.submitted - b.submitted
	);
	return keyed.map(({ paper }) => paper);
}

/** Whether any version of the paper has been reviewed. */
export const paperHasReviews = (paper: { versions: { reviews: { id: string }[] }[] }) =>
	paper.versions.some((version) => version.reviews.length > 0);

/**
 * The share of papers that have received at least one review, in percent, of the papers the
 * statistics count: one sent back without a review (`NOT_REVIEWED`) counts in neither.
 */
export function reviewProgress(
	papers: { status: string; versions: { reviews: { id: string }[] }[] }[]
) {
	const counted = papers.filter((paper) => countsInPaperStatistics(paper.status));
	if (counted.length === 0) return 0;
	return Math.round((counted.filter(paperHasReviews).length / counted.length) * 100);
}

/**
 * The sort column of each paper table, keyed by the group (agenda item) it belongs to. Clicking a
 * column sorts ascending, clicking it again flips the direction.
 */
export function createPaperSortState() {
	const configs = new SvelteMap<string, SortConfig>();

	return {
		get(groupId: string) {
			return configs.get(groupId) ?? null;
		},

		toggle({ groupId, key }: { groupId: string; key: PaperSortKey }) {
			const current = configs.get(groupId);
			configs.set(groupId, {
				key,
				direction: current?.key === key && current.direction === 'asc' ? 'desc' : 'asc'
			});
		}
	};
}
