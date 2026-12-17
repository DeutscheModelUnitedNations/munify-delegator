import { schemaBuilder } from '#api/rumble';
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
import type { ReviewerSpread as ReviewerSpreadShape } from './reviewFeedbackStatistics';
import {
	REVIEWER_SPREAD_MIN_RATINGS,
	REVIEWER_SPREAD_MIN_REVIEWERS,
	REVIEW_FEEDBACK_TAGS
} from '#lib/helpers/reviewFeedback';

registerReviewFeedbackAbilities();

const ReviewFeedbackTagEnum = schemaBuilder.enumType('ReviewFeedbackTag', {
	description: 'Why a review helped or not, as its author tagged it after rating it.',
	values: REVIEW_FEEDBACK_TAGS
});

export const HelpfulnessFeedbackStateEnum = schemaBuilder.enumType('HelpfulnessFeedbackState', {
	description: "Where a review's author is with the survey below it.",
	values: {
		OPEN: { description: 'The author may rate it now.' },
		RATED: { description: 'The author rated it; ratings are final.' },
		NOT_ASKED: {
			description:
				'Not asked: the conference switched the survey off, or the review gave no feedback.'
		}
	} as const
});

const ReviewFeedbackGroup = schemaBuilder
	.objectRef<{
		label: string;
		count: number;
		shown: boolean;
		average: number | null;
		distribution: number[] | null;
	}>('ReviewFeedbackGroup')
	.implement({
		description: 'Ratings grouped by one attribute: an outcome, a paper type or a week.',
		fields: (t) => ({
			label: t.exposeString('label', {
				description:
					'The outcome (paper status), the paper type, or the week (ISO date of its Monday).'
			}),
			count: t.exposeInt('count', { description: 'Ratings in the group.' }),
			shown: t.exposeBoolean('shown', {
				description:
					'Whether average and distribution are given: from `minCount` ratings of two reviewers or more on, and only while the hidden groups together cannot be worked out from the rest.'
			}),
			average: t.exposeFloat('average', { nullable: true }),
			distribution: t.exposeIntList('distribution', {
				nullable: true,
				description: 'How many rated 1, 2, 3, 4 and 5.'
			})
		})
	});

const ReviewerSpread = schemaBuilder
	.objectRef<ReviewerSpreadShape>('ReviewFeedbackReviewerSpread')
	.implement({
		description:
			"How far the reviewers' feedback differs in helpfulness, without naming anybody: over reviewers with at least `minRatings` ratings, shown from `minReviewers` such reviewers on.",
		fields: (t) => ({
			minRatings: t.int({ resolve: () => REVIEWER_SPREAD_MIN_RATINGS }),
			minReviewers: t.int({ resolve: () => REVIEWER_SPREAD_MIN_REVIEWERS }),
			reviewers: t.exposeInt('reviewers', {
				description: 'Reviewers with at least `minRatings` ratings.'
			}),
			shown: t.exposeBoolean('shown'),
			averageSpread: t.exposeFloat('averageSpread', {
				nullable: true,
				description: "Standard deviation of the reviewers' averages."
			}),
			lowestAverage: t.exposeFloat('lowestAverage', { nullable: true }),
			highestAverage: t.exposeFloat('highestAverage', { nullable: true }),
			averageHistogram: t.exposeIntList('averageHistogram', {
				nullable: true,
				description:
					"How many reviewers' averages fall into each half point from 1 to 5 ([1, 1.5), [1.5, 2), …, [4.5, 5])."
			}),
			reviewerEffect: t.exposeFloat('reviewerEffect', {
				nullable: true,
				description:
					'Share of the variance of the ratings that lies between reviewers (ICC(1), 0 to 1): near 0 the feedback is about equally helpful whoever wrote it.'
			})
		})
	});

const ReviewFeedbackTagCount = schemaBuilder
	.objectRef<{ tag: (typeof REVIEW_FEEDBACK_TAGS)[number]; count: number }>(
		'ReviewFeedbackTagCount'
	)
	.implement({
		fields: (t) => ({
			tag: t.field({ type: ReviewFeedbackTagEnum, resolve: (row) => row.tag }),
			count: t.exposeInt('count')
		})
	});

type Statistics = Awaited<ReturnType<typeof reviewFeedbackStatisticsOfConference>>;

const ReviewFeedbackStatistics = schemaBuilder
	.objectRef<Statistics>('ReviewFeedbackStatistics')
	.implement({
		description:
			'How helpful the authors found the reviews of a conference: anonymous ratings (1-5) with optional tags. No figure names an author or a reviewer.',
		fields: (t) => ({
			minCount: t.exposeInt('minCount', {
				description: 'Groups with fewer ratings show their size only.'
			}),
			rateableReviews: t.exposeInt('rateableReviews', {
				description: 'Reviews with feedback (accepted or changes requested) an author could rate.'
			}),
			ratedReviews: t.exposeInt('ratedReviews', {
				description:
					'Of `rateableReviews`, the ones rated: the response rate. `count` can be higher, ratings outlive deleted papers.'
			}),
			count: t.int({ resolve: (stats) => stats.overall.count }),
			shown: t.boolean({
				description: 'Whether the figures are given: from `minCount` ratings on.',
				resolve: (stats) => stats.overall.shown
			}),
			average: t.float({ nullable: true, resolve: (stats) => stats.overall.summary?.average }),
			median: t.float({ nullable: true, resolve: (stats) => stats.overall.summary?.median }),
			standardDeviation: t.float({
				nullable: true,
				resolve: (stats) => stats.overall.summary?.standardDeviation
			}),
			lowerQuartile: t.float({
				nullable: true,
				resolve: (stats) => stats.overall.summary?.lowerQuartile
			}),
			upperQuartile: t.float({
				nullable: true,
				resolve: (stats) => stats.overall.summary?.upperQuartile
			}),
			distribution: t.intList({ nullable: true, resolve: (stats) => stats.overall.distribution }),
			tags: t.field({
				type: [ReviewFeedbackTagCount],
				description: 'How often each tag was given, most first; empty while `shown` is false.',
				resolve: (stats) => stats.tags
			}),
			reviewerSpread: t.field({ type: ReviewerSpread, resolve: (stats) => stats.reviewerSpread }),
			byOutcome: t.field({
				type: [ReviewFeedbackGroup],
				resolve: (stats) =>
					stats.byOutcome.map(({ outcome, ...group }) => ({ label: outcome, ...group }))
			}),
			byPaperType: t.field({
				type: [ReviewFeedbackGroup],
				resolve: (stats) =>
					stats.byPaperType.map(({ paperType, ...group }) => ({ label: paperType, ...group }))
			}),
			byWeek: t.field({
				type: [ReviewFeedbackGroup],
				resolve: (stats) =>
					stats.byWeek.map(({ week, ...group }) => ({
						label: week.toISOString().slice(0, 10),
						...group
					}))
			})
		})
	});

schemaBuilder.queryFields((t) => ({
	reviewFeedbackStatistics: t.field({
		description:
			"How helpful the authors found the conference's reviews: overall figures, the spread between reviewers (nobody named), and breakdowns by outcome, paper type and week. For the team (FORBIDDEN otherwise), like the rest of the statistics.",
		type: ReviewFeedbackStatistics,
		args: { conferenceId: t.arg.id({ required: true }) },
		resolve: async (_root, args, ctx) => {
			await assertCanReadStatistics({ ctx, conferenceId: args.conferenceId });
			return reviewFeedbackStatisticsOfConference(args.conferenceId);
		}
	})
}));

schemaBuilder.mutationFields((t) => ({
	rateReview: t.field({
		description:
			"Rates how helpful a review of the caller's own paper was, 1 (not helpful) to 5 (very helpful). Stored anonymously, without the review, the paper or the author; final. Answers the rating's id, for `addReviewFeedbackTags`. NOT_FOUND unless the caller wrote the paper, FORBIDDEN while impersonating or for an AI assistant, CONFLICT when rated before, switched off or the review gave no feedback.",
		type: 'ID',
		args: {
			reviewId: t.arg.id({ required: true }),
			rating: t.arg.int({ required: true }).validate(reviewRatingSchema)
		},
		resolve: async (_root, args, ctx) => {
			await assertCanRateReview({ ctx, reviewId: args.reviewId });
			return rateReview({ reviewId: args.reviewId, rating: args.rating });
		}
	}),
	addReviewFeedbackTags: t.field({
		description:
			'Adds why the review helped or not to a rating just given (`rateReview` answered its id): once, like the rating. CONFLICT when it has tags already.',
		type: 'Boolean',
		args: {
			reviewId: t.arg.id({ required: true }),
			feedbackId: t.arg.id({ required: true }),
			tags: t
				.arg({ type: [ReviewFeedbackTagEnum], required: true })
				.validate(reviewFeedbackTagsSchema)
		},
		resolve: async (_root, args, ctx) => {
			await assertCanRateReview({ ctx, reviewId: args.reviewId });
			const scope = await ratingScopeOfReview(args.reviewId);
			if (!scope) return false;
			await addReviewFeedbackTags({ feedbackId: args.feedbackId, scope, tags: args.tags });
			return true;
		}
	})
}));
