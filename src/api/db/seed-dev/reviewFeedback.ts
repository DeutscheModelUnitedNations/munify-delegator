import { faker } from '@faker-js/faker';
import type * as schema from '../schema';
import { reviewerKeyOf, weekOf } from '../../handlers/reviewFeedback/reviewerKey';
import { isRateableOutcome, type ReviewFeedbackTag } from '../../../lib/helpers/reviewFeedback';
import type { ConferenceSeed } from './context';

type Review = typeof schema.paperReview.$inferInsert;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * How the authors find each reviewer's feedback, on average: one stands out, one falls behind,
 * so the statistics have something to tell.
 */
const REVIEWER_MEAN: Record<string, number> = {
	'dev-team-reviewer': 4.4,
	'dev-team-pm': 3.9,
	'dev-team-content-lead': 4.1,
	'dev-team-coordinator': 2.4,
	'dev-team-care': 3.3
};

const PRAISE: ReviewFeedbackTag[] = ['CLEAR', 'SPECIFIC', 'ACTIONABLE', 'ENCOURAGING'];
const CRITICISM: ReviewFeedbackTag[] = ['TOO_SHORT', 'HARD_TO_UNDERSTAND', 'TOO_HARSH'];

function ratingFor(reviewerId: string) {
	const mean = REVIEWER_MEAN[reviewerId] ?? 3.5;
	return Math.min(5, Math.max(1, Math.round(mean + faker.number.float({ min: -1.2, max: 1.2 }))));
}

function tagsFor(rating: number): ReviewFeedbackTag[] {
	// some authors skip the reasons
	if (faker.number.float() < 0.3) return [];
	const pool = rating >= 4 ? PRAISE : rating <= 2 ? CRITICISM : [...PRAISE, ...CRITICISM];
	return faker.helpers.arrayElements(pool, { min: 1, max: 2 });
}

/** Whether the seed rates a review: the persona's one chosen review, ~85% of the crowd's. */
function isRated({
	review,
	persona,
	ratedPersonaReview
}: {
	review: Review;
	persona: boolean;
	ratedPersonaReview: Review | undefined;
}) {
	if (!isRateableOutcome(review.statusAfter ?? '')) return false;
	return persona ? review === ratedPersonaReview : faker.number.float() <= 0.85;
}

/**
 * The authors' ratings of the reviews `addPapers` wrote for the conference: most of the crowd's,
 * and of the persona `dev-delegate`'s accepted paper only the first review, so the second still
 * asks. Stored as the app stores them: a receipt per rated review, the rating apart from it.
 */
export async function addReviewFeedback({
	cs,
	reviews
}: {
	cs: ConferenceSeed;
	reviews: Review[];
}) {
	if (!cs.plan.with.reviewFeedback) return;
	const secret = process.env.CERTIFICATE_SECRET ?? '';
	const personaParticipantIds = new Set(
		['dev-delegate', 'dev-head-delegate', 'dev-delegate-minor', 'dev-nsa-delegate'].map(
			(userId) => cs.participant(userId).id
		)
	);
	const personaDelegate = cs.participant('dev-delegate').id;

	const paperOfVersion = new Map(
		cs.batch.paperVersion.map((version) => [version.id, version.paperId] as const)
	);
	const paperById = new Map(cs.batch.paper.map((paper) => [paper.id, paper] as const));

	// the persona's first rateable review (on their accepted paper): rated; the rest of theirs open
	const personaReviews = reviews.filter((review) => {
		const paper = paperById.get(paperOfVersion.get(review.paperVersionId) ?? '');
		return (
			paper?.authorParticipantId === personaDelegate && isRateableOutcome(review.statusAfter ?? '')
		);
	});
	const ratedPersonaReview = personaReviews.at(0);

	for (const review of reviews) {
		const paper = paperById.get(paperOfVersion.get(review.paperVersionId) ?? '');
		if (!paper || !review.id || !review.statusAfter) continue;
		const persona = personaParticipantIds.has(paper.authorParticipantId);
		if (!isRated({ review, persona, ratedPersonaReview })) continue;

		const rating = persona ? 4 : ratingFor(review.reviewerId);
		const reviewedAt = review.createdAt instanceof Date ? review.createdAt : new Date();
		const ratedAt = new Date(
			Math.min(Date.now(), reviewedAt.getTime() + faker.number.int({ min: 0, max: 4 }) * DAY_MS)
		);
		cs.batch.reviewFeedbackReceipt.push({ paperReviewId: review.id });
		cs.batch.reviewFeedback.push({
			conferenceId: cs.id,
			reviewerKey: await reviewerKeyOf({
				secret,
				conferenceId: cs.id,
				reviewerId: review.reviewerId
			}),
			rating,
			tags: persona ? ['CLEAR', 'ACTIONABLE'] : tagsFor(rating),
			reviewOutcome: review.statusAfter,
			paperType: paper.type,
			week: weekOf(ratedAt)
		});
	}
}
