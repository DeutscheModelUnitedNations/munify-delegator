/**
 * The flag collection's one model: which pieces a flag has and which of them are found, worked
 * out from the flag's papers. The overview (`buildFlagCollection`) and the review result
 * (`createPaperReview`, which compares the flag before and after the review) both build flags
 * here, so they cannot disagree.
 *
 * - A paper counts once it is out of draft and not sent back without a review (`NOT_REVIEWED`,
 *   its current status); a piece is found once a counting paper on it has a review giving
 *   feedback, and unlocked once there is a counting paper on it.
 * - A nation has one piece per agenda item of the committees it sits in. Papers on other agenda
 *   items (a member who moved committee keeps their papers) belong to no piece.
 * - A non-state actor has three pieces: its introduction paper, and the first two of its other
 *   papers in the order their first reviews were written.
 */
import { m } from '#lib/paraglide/messages';
import type * as schema from '#api/db/schema/index';

export type PieceState = 'LOCKED' | 'UNLOCKED' | 'FOUND';

export interface FlagPiece {
	id: string;
	agendaItemId: string | null;
	agendaItemTitle: string | null;
	committeeAbbreviation: string | null;
	state: PieceState;
}

/** What the model needs of a paper. `firstReviewedAt` is null for a paper without a review. */
export type FlagModelPaper = {
	id: string;
	type: (typeof schema.paper.$inferSelect)['type'];
	status: (typeof schema.paper.$inferSelect)['status'];
	agendaItemId: string | null;
	firstReviewedAt: Date | null;
};

export type NationAgendaItem = {
	agendaItemId: string;
	agendaItemTitle: string;
	committeeAbbreviation: string;
};

const NSA_PIECE_COUNT = 3;

function pieceState({ found, unlocked }: { found: boolean; unlocked: boolean }): PieceState {
	if (found) return 'FOUND';
	if (unlocked) return 'UNLOCKED';
	return 'LOCKED';
}

/**
 * Papers that count for a flag at all: drafts are the author's alone, and a paper sent back
 * without a review counts again once it is handed in anew.
 */
function countingPapers(papers: readonly FlagModelPaper[]) {
	return papers.filter((paper) => paper.status !== 'DRAFT' && paper.status !== 'NOT_REVIEWED');
}

/** A nation's pieces: one per agenda item of its committees. */
export function nationPieces({
	alpha3Code,
	agendaItems,
	papers
}: {
	alpha3Code: string;
	agendaItems: readonly NationAgendaItem[];
	papers: readonly FlagModelPaper[];
}): FlagPiece[] {
	const counting = countingPapers(papers);
	return agendaItems.map((agendaItem) => {
		const onItem = counting.filter((paper) => paper.agendaItemId === agendaItem.agendaItemId);
		return {
			id: `${alpha3Code}:${agendaItem.agendaItemId}`,
			agendaItemId: agendaItem.agendaItemId,
			agendaItemTitle: agendaItem.agendaItemTitle,
			committeeAbbreviation: agendaItem.committeeAbbreviation,
			state: pieceState({
				found: onItem.some((paper) => paper.firstReviewedAt !== null),
				unlocked: onItem.length > 0
			})
		};
	});
}

/** Reviewed papers first, in the order of their first reviews, then the others; ids break ties. */
function byFirstReview(a: FlagModelPaper, b: FlagModelPaper) {
	const aTime = a.firstReviewedAt?.getTime() ?? Number.POSITIVE_INFINITY;
	const bTime = b.firstReviewedAt?.getTime() ?? Number.POSITIVE_INFINITY;
	if (aTime !== bTime) return aTime - bTime;
	return a.id.localeCompare(b.id);
}

/** A non-state actor's pieces: the introduction paper, then two more papers of any other type. */
export function nsaPieces({
	nsaId,
	papers
}: {
	nsaId: string;
	papers: readonly FlagModelPaper[];
}): FlagPiece[] {
	const counting = countingPapers(papers);
	const introductions = counting.filter((paper) => paper.type === 'INTRODUCTION_PAPER');
	const others = counting.filter((paper) => paper.type !== 'INTRODUCTION_PAPER');
	const reviewedOthers = others
		.filter((paper) => paper.firstReviewedAt !== null)
		.sort(byFirstReview);

	const introduction: FlagPiece = {
		id: `nsa:${nsaId}:0`,
		agendaItemId: null,
		agendaItemTitle: m.paperTypeIntroductionPaper(),
		committeeAbbreviation: null,
		state: pieceState({
			found: introductions.some((paper) => paper.firstReviewedAt !== null),
			unlocked: introductions.length > 0
		})
	};
	const further = Array.from({ length: NSA_PIECE_COUNT - 1 }, (_unused, index) => ({
		id: `nsa:${nsaId}:${index + 1}`,
		agendaItemId: null,
		agendaItemTitle: m.paperPieceNumbered({ number: index + 2 }),
		committeeAbbreviation: null,
		state: pieceState({ found: reviewedOthers.length > index, unlocked: others.length > index })
	}));
	return [introduction, ...further];
}

/** A flag's counters, derived from its pieces. */
export function progressOf(pieces: readonly FlagPiece[]) {
	const foundPieces = pieces.filter((piece) => piece.state === 'FOUND').length;
	return {
		totalPieces: pieces.length,
		foundPieces,
		unlockedPieces: pieces.filter((piece) => piece.state === 'UNLOCKED').length,
		isComplete: pieces.length > 0 && foundPieces === pieces.length
	};
}

/** The piece that is found in `after` but was not in `before`, if any. */
export function newlyFoundPiece({
	before,
	after
}: {
	before: readonly FlagPiece[];
	after: readonly FlagPiece[];
}) {
	const foundBefore = new Set(
		before.filter((piece) => piece.state === 'FOUND').map((piece) => piece.id)
	);
	return after.find((piece) => piece.state === 'FOUND' && !foundBefore.has(piece.id));
}

/** How a piece is named to the reviewer who found it. */
export function pieceLabel(piece: FlagPiece) {
	if (piece.committeeAbbreviation && piece.agendaItemTitle) {
		return `${piece.committeeAbbreviation}: ${piece.agendaItemTitle}`;
	}
	return piece.agendaItemTitle ?? m.paperPieceFallback();
}

/**
 * The order flags are listed in: the most complete first (found pieces over all pieces), then
 * the most pieces found, then by name. Flags are sorted here only; the client keeps this order.
 */
export function compareFlagsByProgress(
	a: { foundPieces: number; totalPieces: number; name: string },
	b: { foundPieces: number; totalPieces: number; name: string }
) {
	const ratio = (flag: { foundPieces: number; totalPieces: number }) =>
		flag.totalPieces > 0 ? flag.foundPieces / flag.totalPieces : 0;
	if (ratio(a) !== ratio(b)) return ratio(b) - ratio(a);
	if (a.foundPieces !== b.foundPieces) return b.foundPieces - a.foundPieces;
	return a.name.localeCompare(b.name);
}
