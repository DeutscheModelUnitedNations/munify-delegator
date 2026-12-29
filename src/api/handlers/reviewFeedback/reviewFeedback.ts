import { validated } from '#api/services/argSchemas';
import { queryField, mutationField, enumType, objectType } from '#api/rumble';
import {
	addReviewFeedbackTags,
	ratingScopeOfReview,
	rateReview,
	reviewFeedbackStatisticsOfConference,
	reviewFeedbackTagsSchema,
	reviewRatingSchema
} from './reviewFeedbackService';
import { assertCanRateReview, registerReviewFeedbackAbilities } from './reviewFeedbackPermissions';
import { assertCanReadStatistics } from '#api/handlers/statistics/statisticsPermissions';
import {
	REVIEWER_SPREAD_MIN_RATINGS,
	REVIEWER_SPREAD_MIN_REVIEWERS,
	REVIEW_FEEDBACK_TAGS
} from '#lib/helpers/reviewFeedback';

registerReviewFeedbackAbilities();

const ReviewFeedbackTagEnum = enumType('ReviewFeedbackTag', {
	description: 'Why a review helped or not, as its author tagged it after rating it.',
	values: REVIEW_FEEDBACK_TAGS
});

export const HelpfulnessFeedbackStateEnum = enumType('HelpfulnessFeedbackState', {
	description:
		"Where a review's author is with the survey below it: OPEN, they may rate it now; RATED, they did, and ratings are final; NOT_ASKED, the conference switched the survey off, or the review gave no feedback.",
	values: ['OPEN', 'RATED', 'NOT_ASKED']
});

const ReviewFeedbackGroup = objectType('ReviewFeedbackGroup', {
	description: 'Ratings grouped by one attribute: an outcome, a paper type or a week.',
	fields: {
		label: {
			type: 'String',
			description:
				'The outcome (paper status), the paper type, or the week (ISO date of its Monday).'
		},
		count: { type: 'Int', description: 'Ratings in the group.' },
		shown: {
			type: 'Boolean',
			description:
				'Whether average and distribution are given: from `minCount` ratings of two reviewers or more on, and only while the hidden groups together cannot be worked out from the rest.'
		},
		average: { type: 'Float', nullable: true },
		distribution: { type: ['Int'], nullable: true, description: 'How many rated 1, 2, 3, 4 and 5.' }
	}
});

const ReviewerSpread = objectType('ReviewFeedbackReviewerSpread', {
	description:
		"How far the reviewers' feedback differs in helpfulness, without naming anybody: over reviewers with at least `minRatings` ratings, shown from `minReviewers` such reviewers on.",
	fields: {
		minRatings: 'Int',
		minReviewers: 'Int',
		reviewers: { type: 'Int', description: 'Reviewers with at least `minRatings` ratings.' },
		shown: 'Boolean',
		averageSpread: {
			type: 'Float',
			nullable: true,
			description: "Standard deviation of the reviewers' averages."
		},
		lowestAverage: { type: 'Float', nullable: true },
		highestAverage: { type: 'Float', nullable: true },
		averageHistogram: {
			type: ['Int'],
			nullable: true,
			description:
				"How many reviewers' averages fall into each half point from 1 to 5 ([1, 1.5), [1.5, 2), …, [4.5, 5])."
		},
		reviewerEffect: {
			type: 'Float',
			nullable: true,
			description:
				'Share of the variance of the ratings that lies between reviewers (ICC(1), 0 to 1): near 0 the feedback is about equally helpful whoever wrote it.'
		}
	}
});

const ReviewFeedbackTagCount = objectType('ReviewFeedbackTagCount', {
	fields: { tag: ReviewFeedbackTagEnum, count: 'Int' }
});

type Statistics = Awaited<ReturnType<typeof reviewFeedbackStatisticsOfConference>>;

/** The statistics as the API answers them: the overall figures beside the breakdowns. */
function statisticsAnswer({
	overall,
	byOutcome,
	byPaperType,
	byWeek,
	reviewerSpread,
	...rest
}: Statistics) {
	return {
		...rest,
		...overall.summary,
		count: overall.count,
		shown: overall.shown,
		distribution: overall.distribution,
		reviewerSpread: {
			...reviewerSpread,
			minRatings: REVIEWER_SPREAD_MIN_RATINGS,
			minReviewers: REVIEWER_SPREAD_MIN_REVIEWERS
		},
		byOutcome: byOutcome.map(({ outcome, ...group }) => ({ label: outcome, ...group })),
		byPaperType: byPaperType.map(({ paperType, ...group }) => ({ label: paperType, ...group })),
		byWeek: byWeek.map(({ week, ...group }) => ({
			label: week.toISOString().slice(0, 10),
			...group
		}))
	};
}

const ReviewFeedbackStatistics = objectType('ReviewFeedbackStatistics', {
	description:
		'How helpful the authors found the reviews of a conference: anonymous ratings (1-5) with optional tags. No figure names an author or a reviewer.',
	fields: {
		minCount: { type: 'Int', description: 'Groups with fewer ratings show their size only.' },
		rateableReviews: {
			type: 'Int',
			description: 'Reviews with feedback (accepted or changes requested) an author could rate.'
		},
		ratedReviews: {
			type: 'Int',
			description:
				'Of `rateableReviews`, the ones rated: the response rate. `count` can be higher, ratings outlive deleted papers.'
		},
		count: 'Int',
		shown: {
			type: 'Boolean',
			description: 'Whether the figures are given: from `minCount` ratings on.'
		},
		average: {
			type: 'Float',
			nullable: true
		},
		median: {
			type: 'Float',
			nullable: true
		},
		standardDeviation: {
			type: 'Float',
			nullable: true
		},
		lowerQuartile: {
			type: 'Float',
			nullable: true
		},
		upperQuartile: {
			type: 'Float',
			nullable: true
		},
		distribution: {
			type: ['Int'],
			nullable: true
		},
		tags: {
			type: [ReviewFeedbackTagCount],
			description: 'How often each tag was given, most first; empty while `shown` is false.'
		},
		reviewerSpread: ReviewerSpread,
		byOutcome: [ReviewFeedbackGroup],
		byPaperType: [ReviewFeedbackGroup],
		byWeek: [ReviewFeedbackGroup]
	}
});

queryField('reviewFeedbackStatistics', {
	description:
		"How helpful the authors found the conference's reviews: overall figures, the spread between reviewers (nobody named), and breakdowns by outcome, paper type and week. For the team (FORBIDDEN otherwise), like the rest of the statistics.",
	type: ReviewFeedbackStatistics,
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanReadStatistics({ ctx, conferenceId: args.conferenceId });
		return statisticsAnswer(await reviewFeedbackStatisticsOfConference(args.conferenceId));
	}
});

mutationField('rateReview', {
	description:
		"Rates how helpful a review of the caller's own paper was, 1 (not helpful) to 5 (very helpful). Stored anonymously, without the review, the paper or the author; final. Answers the rating's id, for `addReviewFeedbackTags`. NOT_FOUND unless the caller wrote the paper, FORBIDDEN while impersonating or for an AI assistant, CONFLICT when rated before, switched off or the review gave no feedback.",
	type: 'ID',
	args: { reviewId: 'ID', rating: 'Int' },
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { rating: reviewRatingSchema } });
		await assertCanRateReview({ ctx, reviewId: args.reviewId });
		return rateReview({ reviewId: args.reviewId, rating: args.rating });
	}
});

mutationField('addReviewFeedbackTags', {
	description:
		'Adds why the review helped or not to a rating just given (`rateReview` answered its id): once, like the rating. CONFLICT when it has tags already.',
	type: 'Boolean',
	args: { reviewId: 'ID', feedbackId: 'ID', tags: [ReviewFeedbackTagEnum] },
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { tags: reviewFeedbackTagsSchema } });
		await assertCanRateReview({ ctx, reviewId: args.reviewId });
		const scope = await ratingScopeOfReview(args.reviewId);
		if (!scope) return false;
		await addReviewFeedbackTags({ feedbackId: args.feedbackId, scope, tags: args.tags });
		return true;
	}
});
