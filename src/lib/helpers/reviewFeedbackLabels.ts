import { m } from '#lib/paraglide/messages';
import { reviewerEffectBand, type ReviewFeedbackTag } from './reviewFeedback';

const RATING_LABELS: Record<number, () => string> = {
	1: m.reviewRating1,
	2: m.reviewRating2,
	3: m.reviewRating3,
	4: m.reviewRating4,
	5: m.reviewRating5
};

/** The label of a rating on the 1–5 scale. */
export function reviewRatingLabel(rating: number) {
	return RATING_LABELS[rating]?.() ?? String(rating);
}

const TAG_LABELS: Record<ReviewFeedbackTag, () => string> = {
	CLEAR: m.reviewFeedbackTagClear,
	SPECIFIC: m.reviewFeedbackTagSpecific,
	ACTIONABLE: m.reviewFeedbackTagActionable,
	ENCOURAGING: m.reviewFeedbackTagEncouraging,
	TOO_SHORT: m.reviewFeedbackTagTooShort,
	HARD_TO_UNDERSTAND: m.reviewFeedbackTagHardToUnderstand,
	TOO_HARSH: m.reviewFeedbackTagTooHarsh
};

export function reviewFeedbackTagLabel(tag: ReviewFeedbackTag) {
	return TAG_LABELS[tag]();
}

const OUTCOME_LABELS: Record<string, () => string> = {
	ACCEPTED: m.paperStatusAccepted,
	CHANGES_REQUESTED: m.paperStatusChangesRequested
};

/** The verdict a rated review gave, as the paper status it set. */
export function reviewOutcomeLabel(outcome: string) {
	return OUTCOME_LABELS[outcome]?.() ?? outcome;
}

const PAPER_TYPE_LABELS: Record<string, () => string> = {
	POSITION_PAPER: m.paperTypePositionPaper,
	WORKING_PAPER: m.paperTypeWorkingPaper,
	INTRODUCTION_PAPER: m.paperTypeIntroductionPaper
};

export function reviewedPaperTypeLabel(paperType: string) {
	return PAPER_TYPE_LABELS[paperType]?.() ?? paperType;
}

const EFFECT_LABELS = {
	UNIFORM: m.reviewFeedbackReviewerEffectUniform,
	MODERATE: m.reviewFeedbackReviewerEffectModerate,
	STRONG: m.reviewFeedbackReviewerEffectStrong
} as const;

/** What a reviewer effect (`reviewerEffect`, 0 to 1) means, in words. */
export function reviewerEffectLabel(effect: number) {
	return EFFECT_LABELS[reviewerEffectBand(effect)]();
}
