import { enum_, object, schemaBuilder, type ApiContext } from '#api/rumble';
import { requestBatch } from '#api/services/requestBatch';
import { editorDocumentSchema } from '#api/handlers/paper/paperService';
import {
	createPaperReview,
	maskedReviewComments,
	noReviewArgsSchema,
	noReviewOfArgs,
	noReviewReasonSchema,
	reviewAnonymityArgsSchema,
	reviewAnonymousNameSchema,
	reviewVerdictSchema
} from './paperReviewService';
import {
	assertCanReviewPaper,
	registerPaperReviewAbilities,
	reviewIdsWithReadableText
} from './paperReviewPermissions';
import { MASK, type ReviewDocument } from './reviewNameMask';
import { HelpfulnessFeedbackStateEnum } from '../reviewFeedback/reviewFeedback';
import {
	helpfulnessFeedbackOf,
	type HelpfulnessFeedbackState
} from '../reviewFeedback/reviewFeedbackService';
import { inPersonRater, ownReviewIds } from '../reviewFeedback/reviewFeedbackPermissions';

registerPaperReviewAbilities();

/**
 * The masked texts of every review a request asks for, in one query: of those whose text the
 * caller may read (`reviewIdsWithReadableText`); the others answer nothing.
 */
const maskedCommentsOf = requestBatch<ApiContext, ReviewDocument | undefined>(
	async ({ ctx, keys }) => {
		const readable = await reviewIdsWithReadableText({ ctx, reviewIds: keys });
		return maskedReviewComments(keys.filter((id) => readable.has(id)));
	}
);

/**
 * The survey state of every review a request asks for whose author the caller is, rating in
 * person; the others answer nothing.
 */
const helpfulnessFeedbackBatch = requestBatch<ApiContext, HelpfulnessFeedbackState>(
	async ({ ctx, keys }) => {
		if (!inPersonRater(ctx)) return new Map();
		return helpfulnessFeedbackOf([...(await ownReviewIds({ ctx, reviewIds: keys }))]);
	}
);

object({
	table: 'paperReview',
	adjust: (t) => ({
		maskedComments: t.field({
			description: `The review's text (\`comments\`, a TipTap document) with the names its reviewer greets or signs with replaced by "${MASK}": their profile name (also typos, umlaut spellings, initials and middle names next to it) and the name the review was published under. Best effort: other names in the text (the delegates', colleagues') stay. "${MASK}" as a whole when the text cannot be masked with confidence. For AI assistants, which read \`comments\` redacted.`,
			type: 'JSON',
			resolve: async (review, _args, ctx) =>
				(await maskedCommentsOf({ ctx, key: review.id })) ?? MASK
		}),
		helpfulnessFeedback: t.field({
			description:
				"For the paper's author, in person: whether they are asked how helpful the review was (`rateReview`) or rated it already. Null for everybody else. Never the rating: that is stored without the review.",
			type: HelpfulnessFeedbackStateEnum,
			nullable: true,
			resolve: async (review, _args, ctx) =>
				(await helpfulnessFeedbackBatch({ ctx, key: review.id })) ?? null
		})
	})
});
const paperStatusEnum = enum_({ tsName: 'paperStatus' });
const anonymousAsEnum = enum_({ tsName: 'paperReviewAnonymousAs' });
const noReviewReasonEnum = enum_({ tsName: 'paperNoReviewReason' });

/** Which kind of flag a newly found piece belongs to. */
const FlagTypeForUnlock = schemaBuilder.enumType('FlagTypeForUnlock', {
	values: ['NATION', 'NSA'] as const
});

const UnlockedPieceData = schemaBuilder.simpleObject('UnlockedPieceData', {
	fields: (t) => ({
		flagId: t.string(),
		flagName: t.string(),
		flagType: t.field({ type: FlagTypeForUnlock }),
		flagAlpha2Code: t.string({ nullable: true }),
		flagAlpha3Code: t.string({ nullable: true }),
		icon: t.string({ nullable: true }),
		pieceName: t.string(),
		foundCount: t.int(),
		totalCount: t.int(),
		isComplete: t.boolean()
	})
});

const CreatePaperReviewResult = schemaBuilder.simpleObject('CreatePaperReviewResult', {
	fields: (t) => ({
		reviewId: t.string(),
		pieceUnlocked: t.boolean(),
		unlockedPieceData: t.field({ type: UnlockedPieceData, nullable: true }),
		showReviewedPapersHint: t.boolean({
			description:
				'True once per reviewer, with their first review on a team that hears of changes on the papers it reviewed: the app explains that then.'
		})
	})
});

schemaBuilder.mutationFields((t) => ({
	createPaperReview: t.field({
		description:
			"Records a reviewer's verdict on a paper's latest version: ACCEPTED, CHANGES_REQUESTED, or NOT_REVIEWED (sent back without feedback, with a reason; the paper is then hidden from other delegations until handed in again). Besides writing the review it gives the paper and version that status, has the author told (the `PAPER_REVIEWED` mail, `PAPER_NOT_REVIEWED` for NOT_REVIEWED, where the conference sends it) and the paper's earlier reviewers (their notices about reviewed papers) and reports the \"piece\" of the flag collection - the gamified progress display - that the review found, counted exactly as `flagCollection` counts it: a nation has one piece per agenda item of its committees, found once a non-draft paper on it is reviewed; a non-state actor has its introduction paper and the first two other papers to be reviewed. Reviews of the same flag are counted one after the other. NOT_FOUND for anyone but the conference's paper team, CONFLICT for a draft.",
		type: CreatePaperReviewResult,
		args: {
			paperId: t.arg.id({ required: true }),
			comments: t.arg({ type: 'JSON', required: true }).validate(editorDocumentSchema),
			newStatus: t
				.arg({
					type: paperStatusEnum,
					required: true,
					description:
						'The verdict: ACCEPTED, CHANGES_REQUESTED, or NOT_REVIEWED to send the paper back without feedback (with `noReviewReason`).'
				})
				.validate(reviewVerdictSchema),
			noReviewReason: t
				.arg({
					type: noReviewReasonEnum,
					required: false,
					description:
						'Why the paper gets no feedback, with `newStatus: NOT_REVIEWED` and only with it. The authors read a standard text for it above the comments.'
				})
				.validate(noReviewReasonSchema.nullish()),
			duplicateOfPaperId: t.arg.id({
				required: false,
				description:
					'For `noReviewReason: DUPLICATE` (and only then): the paper of the same delegation that counts instead.'
			}),
			anonymousAs: t.arg({
				type: anonymousAsEnum,
				required: false,
				description:
					"Publishes the review under this name: its author reads it instead of the reviewer's. CUSTOM takes the name from `anonymousName`. Left out, the review carries the reviewer's name."
			}),
			anonymousName: t.arg
				.string({
					required: false,
					description: 'The name to publish under, with `anonymousAs: CUSTOM` and only with it.'
				})
				.validate(reviewAnonymousNameSchema)
		},
		validate: reviewAnonymityArgsSchema.pipe(
			noReviewArgsSchema({ verdictKey: 'newStatus', commentKey: 'comments', complete: true })
		),
		resolve: async (_root, args, ctx) => {
			const { reviewerId } = await assertCanReviewPaper({ ctx, paperId: args.paperId });
			return createPaperReview({
				paperId: args.paperId,
				comments: args.comments,
				verdict: args.newStatus,
				reviewerId,
				anonymousAs: args.anonymousAs ?? null,
				anonymousName: args.anonymousName ?? null,
				noReview: noReviewOfArgs(args),
				origin: ctx.requestUrl().origin
			});
		}
	})
}));
