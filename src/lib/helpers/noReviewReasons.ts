import type { PapernoreviewreasonEnum } from '#lib/api/rumbleClient/client';
import { m } from '#lib/paraglide/messages';
import type { Locale } from '#lib/paraglide/runtime';

/**
 * Why a review sent a paper back without feedback (`NOT_REVIEWED`, `docs/plans/paper-no-review.md`):
 * the reasons in the order the review editor offers them (`OTHER` last, discouraged), their
 * labels, and the standard text the participants read for each, above the reviewer's comment.
 */

export type NoReviewReason = PapernoreviewreasonEnum;

export const NO_REVIEW_REASONS = [
	'DUPLICATE',
	'WRONG_AGENDA_ITEM',
	'WRONG_PAPER_TYPE',
	'NOT_REVIEWABLE',
	'DIPLOMATIC_CODE',
	'OTHER'
] as const satisfies readonly NoReviewReason[];

type Options = { locale?: Locale };

const LABELS: Record<NoReviewReason, (options: Options) => string> = {
	DUPLICATE: (o) => m.noReviewReasonDuplicate({}, o),
	WRONG_AGENDA_ITEM: (o) => m.noReviewReasonWrongAgendaItem({}, o),
	WRONG_PAPER_TYPE: (o) => m.noReviewReasonWrongPaperType({}, o),
	NOT_REVIEWABLE: (o) => m.noReviewReasonNotReviewable({}, o),
	DIPLOMATIC_CODE: (o) => m.noReviewReasonDiplomaticCode({}, o),
	OTHER: (o) => m.noReviewReasonOther({}, o)
};

const STANDARD_TEXTS: Record<NoReviewReason, ((options: Options) => string) | undefined> = {
	DUPLICATE: (o) => m.noReviewTextDuplicate({}, o),
	WRONG_AGENDA_ITEM: (o) => m.noReviewTextWrongAgendaItem({}, o),
	WRONG_PAPER_TYPE: (o) => m.noReviewTextWrongPaperType({}, o),
	NOT_REVIEWABLE: (o) => m.noReviewTextNotReviewable({}, o),
	DIPLOMATIC_CODE: (o) => m.noReviewTextDiplomaticCode({}, o),
	// the comment alone says what was wrong
	OTHER: undefined
};

/** The reason's name, as the review editor and the paper's history show it. */
export function noReviewReasonLabel(reason: NoReviewReason, options: Options = {}) {
	return LABELS[reason](options);
}

/** What the participants read for the reason; undefined for `OTHER`, which only has the comment. */
export function noReviewStandardText(reason: NoReviewReason, options: Options = {}) {
	return STANDARD_TEXTS[reason]?.(options);
}

/** The reason as one line for a mail: its name, then its standard text. */
export function noReviewReasonLine(reason: NoReviewReason, options: Options = {}) {
	const label = noReviewReasonLabel(reason, options);
	const text = noReviewStandardText(reason, options);
	return text ? `${label}: ${text}` : label;
}

/**
 * Whether the participants should start a new paper rather than hand this one in again: it was
 * handed in under the wrong agenda item or as the wrong type, which a paper keeps for good.
 */
export function needsNewPaper(reason: NoReviewReason) {
	return reason === 'WRONG_AGENDA_ITEM' || reason === 'WRONG_PAPER_TYPE';
}
