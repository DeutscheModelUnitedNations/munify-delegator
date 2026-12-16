import type { PapernoreviewreasonEnum, PapertypeEnum } from '#lib/api/rumbleClient/client';
import { needsNewPaper } from '#lib/helpers/noReviewReasons';

interface ReviewFacts {
	createdAt: string | Date;
	statusAfter?: string | null;
	noReviewReason?: PapernoreviewreasonEnum | null;
	duplicateOfPaperId?: string | null;
}

/**
 * The review that sent the paper back without feedback: the newest one with that outcome, which
 * is the paper's last review while it is `NOT_REVIEWED`. Undefined when no review gave a reason.
 */
export function returningReview<R extends ReviewFacts>(reviews: R[]) {
	return reviews
		.filter((review) => review.statusAfter === 'NOT_REVIEWED' && review.noReviewReason)
		.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
		.at(0);
}

/**
 * Where the participants start the paper again when the reason says this one cannot be fixed by
 * handing it in again: the same type under the right agenda item, or the paperhub to pick the
 * right type. Relative to the conference; undefined when handing it in again is the way.
 */
export function newPaperPath({
	reason,
	type
}: {
	reason: PapernoreviewreasonEnum;
	type: PapertypeEnum;
}) {
	if (!needsNewPaper(reason)) return undefined;
	if (reason === 'WRONG_PAPER_TYPE') return 'paperhub';
	return type === 'WORKING_PAPER' ? 'paperhub/newResolution' : `paperhub/newPaper?type=${type}`;
}
