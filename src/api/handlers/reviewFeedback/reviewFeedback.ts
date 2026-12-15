import { schemaBuilder } from '#api/rumble';
import {
	addReviewFeedbackTags,
	conferenceOfReview,
	rateReview,
	reviewFeedbackStatisticsOfConference,
	reviewFeedbackTagsSchema,
	reviewRatingSchema
} from './reviewFeedbackService';
import {
	assertCanRateReview,
	assertCanReadReviewFeedback,
	registerReviewFeedbackAbilities
} from './reviewFeedbackPermissions';
import { REVIEW_FEEDBACK_TAGS } from '#lib/helpers/reviewFeedback';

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

type RatingGroup = {
	count: number;
	shown: boolean;
	average: number | null;
	distribution: number[] | null;
};

type RatingFieldBuilder<Shape extends RatingGroup> = PothosSchemaTypes.ObjectFieldBuilder<
	(typeof schemaBuilder)['$inferSchemaTypes'],
	Shape
>;

/** The fields every group of ratings has: its size, and average and distribution once shown. */
function ratingGroupFields<Shape extends RatingGroup>(t: RatingFieldBuilder<Shape>) {
	return {
		count: t.int({ description: 'Ratings in the group.', resolve: (row) => row.count }),
		shown: t.boolean({
			description:
				'Whether average and distribution are given: only from `minCount` ratings on (and, for breakdowns, of two reviewers or more).',
			resolve: (row) => row.shown
		}),
		average: t.float({ nullable: true, resolve: (row) => row.average }),
		distribution: t.intList({
			nullable: true,
			description: 'How many rated 1, 2, 3, 4 and 5.',
			resolve: (row) => row.distribution
		})
	};
}

const ReviewFeedbackGroup = schemaBuilder
	.objectRef<RatingGroup & { label: string }>('ReviewFeedbackGroup')
	.implement({
		description: 'Ratings grouped by one attribute: an outcome, a paper type or a week.',
		fields: (t) => ({
			label: t.exposeString('label', {
				description:
					'The outcome (paper status), the paper type, or the week (ISO date of its Monday).'
			}),
			...ratingGroupFields(t)
		})
	});

const ReviewFeedbackReviewer = schemaBuilder
	.objectRef<RatingGroup & { code: string; topTags: (typeof REVIEW_FEEDBACK_TAGS)[number][] }>(
		'ReviewFeedbackReviewer'
	)
	.implement({
		description:
			'The ratings of one reviewer, by pseudonym: a code from a keyed hash, the same throughout a conference, which says nothing about who it is.',
		fields: (t) => ({
			code: t.exposeString('code'),
			...ratingGroupFields(t),
			topTags: t.field({
				type: [ReviewFeedbackTagEnum],
				description: 'The tags given most, at most three.',
				resolve: (row) => row.topTags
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
			count: t.int({ resolve: (stats) => stats.overall.count }),
			shown: t.boolean({ resolve: (stats) => stats.overall.shown }),
			average: t.float({ nullable: true, resolve: (stats) => stats.overall.average }),
			distribution: t.intList({ nullable: true, resolve: (stats) => stats.overall.distribution }),
			tags: t.field({ type: [ReviewFeedbackTagCount], resolve: (stats) => stats.tags }),
			reviewers: t.field({
				type: [ReviewFeedbackReviewer],
				description: 'Every rated reviewer by code; those shown first, best average first.',
				resolve: (stats) => stats.reviewers
			}),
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
			"How helpful the authors found the conference's reviews, by reviewer pseudonym, outcome, paper type and week. Project management and content leads only; FORBIDDEN for anybody else.",
		type: ReviewFeedbackStatistics,
		args: { conferenceId: t.arg.id({ required: true }) },
		resolve: async (_root, args, ctx) => {
			await assertCanReadReviewFeedback({ ctx, conferenceId: args.conferenceId });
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
			const conferenceId = await conferenceOfReview(args.reviewId);
			if (!conferenceId) return false;
			await addReviewFeedbackTags({ feedbackId: args.feedbackId, conferenceId, tags: args.tags });
			return true;
		}
	})
}));
