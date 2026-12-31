import { db } from '#api/db/db';
import { validated } from '#api/services/argSchemas';
import {
	queryField,
	mutationField,
	liveQueryField,
	implementObject,
	implementQuery,
	implementCount,
	objectType,
	databaseEnum,
	type ApiContext
} from '#api/rumble';
import { allowed, callerUserId, deleteIfAllowed } from '#api/services/authHelper/utils';
import {
	announcePaperRemoved,
	authorConferenceNumbers,
	authorStatusSchema,
	createPaper,
	nextPaperToReview,
	newPaperStatusSchema,
	reviewStatsOf,
	reviewerLeaderboard,
	updatePaper,
	editorDocumentSchema
} from './paperService';
import {
	assertCanCreatePaper,
	assertCanReadConferencePapers,
	assertCanReviewAgendaItemPapers,
	assertCanReviewPapers,
	assertCanUpdatePaper,
	canReviewPapers,
	paperOfSupervisedDelegation,
	registerPaperAbilities
} from './paperPermissions';
import { requestBatch } from '#api/services/requestBatch';
import { myReviewedPapers } from './reviewedByMe';

registerPaperAbilities();

/**
 * Which of its author's conferences each paper's conference is, for the paper team of that
 * conference (`reviewPapers`) only: whether someone is new tells a reviewer how to word the review.
 * Everyone else reads null, as with the user's own conference count.
 */
const authorConferenceNumberOf = requestBatch<ApiContext, number | null>(async ({ ctx, keys }) => {
	const numbers = await authorConferenceNumbers(keys);
	const conferenceIds = new Set([...numbers.values()].map((row) => row.conferenceId));
	const reviewing = new Set<string>();
	for (const conferenceId of conferenceIds)
		if (await canReviewPapers({ ctx, conferenceId })) reviewing.add(conferenceId);
	return new Map(
		keys.map((id) => {
			const row = numbers.get(id);
			return [id, row && reviewing.has(row.conferenceId) ? row.number : null];
		})
	);
});

const PaperRef = implementObject({
	table: 'paper',
	fields: (t) => ({
		authorConferenceNumber: t.field({
			description:
				"Which of its author's conferences this paper's conference is: 1 for their first, 3 for their third. Earlier conferences count where the author held a seat. Null without an author, and unless the caller reviews papers in this conference (`reviewPapers`).",
			type: 'Int',
			nullable: true,
			resolve: async ({ parent: paper, context: ctx }) =>
				(await authorConferenceNumberOf({ ctx, key: paper.id })) ?? null
		})
	})
});

// `paper(id)` is the single paper view's query, for authors, the paper team and the participants
// alike: the read ability decides who gets which paper.
implementQuery({ table: 'paper' });
implementCount({ table: 'paper' }); // generates `papersCount(where)`, which the team dashboard's card shows
const paperTypeEnum = databaseEnum('paperType');
const paperStatusEnum = databaseEnum('paperStatus');

/**
 * The ids of the submitted papers of a conference matching `where`, as far as the caller may read
 * them: all of them, where `ctx.guarded` stops at the default limit.
 */
const readableSubmittedPapers = async ({
	ctx,
	conferenceId,
	where
}: {
	ctx: ApiContext;
	conferenceId: string;
	where: object;
}) => {
	const papers = await db.query.paper.findMany({
		where: await allowed({
			ctx,
			table: 'paper',
			action: 'read',
			where: { delegation: { conferenceId }, status: { ne: 'DRAFT' as const }, ...where }
		}),
		columns: { id: true }
	});
	return papers.map(({ id }) => id);
};

mutationField('createPaper', {
	description:
		"Writes a new paper with its first version, in the caller's name, for a delegation they are a member of, in that delegation's conference. Refused with FORBIDDEN when the delegation's role does not allow the paper type or agenda item, or the conference takes no new papers of that type from the role (`nsa…Papers` / `nation…Papers` on the conference), and with CONFLICT while the conference takes no papers.",
	type: PaperRef,
	args: {
		delegationId: 'ID',
		agendaItemId: {
			type: 'ID',
			nullable: true,
			description: 'The agenda item it is on; left out for an introduction paper.'
		},
		type: paperTypeEnum,
		content: 'JSON',
		status: {
			type: paperStatusEnum,
			description: 'DRAFT to keep working on it, SUBMITTED to hand it in.'
		}
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: { content: editorDocumentSchema, status: newPaperStatusSchema }
		});
		const { authorParticipantId, conferenceId } = await assertCanCreatePaper({ ctx, args });
		const paperId = await createPaper({
			conferenceId,
			paper: {
				authorParticipantId,
				delegationId: args.delegationId,
				agendaItemId: args.agendaItemId,
				type: args.type,
				content: args.content,
				status: args.status
			},
			origin: ctx.requestUrl().origin
		});

		return paperId;
	}
});

mutationField('updatePaper', {
	description:
		'Saves the paper as a new version rather than editing the previous one. Its author and the paper team edit it; CONFLICT while the conference takes no papers.',
	type: PaperRef,
	args: {
		paperId: 'ID',
		content: 'JSON',
		status: {
			type: paperStatusEnum,
			nullable: true,
			description:
				"The author's DRAFT or SUBMITTED (a resubmission answering a review becomes REVISED; one after a NOT_REVIEWED verdict, the newest review even with drafts saved since, stays SUBMITTED); left out keeps the paper's. Only the author sets it (FORBIDDEN for the paper team, whose verdicts go through reviews)."
		}
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: { content: editorDocumentSchema, status: authorStatusSchema.nullish() }
		});
		const editedByUserId = await assertCanUpdatePaper({
			ctx,
			paperId: args.paperId,
			status: args.status
		});
		await updatePaper({
			paperId: args.paperId,
			content: args.content,
			status: args.status,
			editedByUserId,
			origin: ctx.requestUrl().origin
		});

		return args.paperId;
	}
});

mutationField('deletePaper', {
	description:
		'Deletes a paper with all its versions and reviews: its author while it is a draft, the paper team (`reviewPapers`) any time.',
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await deleteIfAllowed({ ctx, table: 'paper', id: args.id });
		announcePaperRemoved();

		return true;
	}
});

queryField('findIntroductionPapers', {
	description:
		"Introduction papers are the ones with no agenda item - a non-state actor writes one per conference rather than one per topic. For the reviewer hub and the participants' paper view alike; the read ability decides which papers each of them gets. FORBIDDEN for anyone without a part in the conference.",
	type: [PaperRef],
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanReadConferencePapers({ ctx, conferenceId: args.conferenceId });

		return readableSubmittedPapers({
			ctx,
			conferenceId: args.conferenceId,
			where: { agendaItemId: { isNull: true } }
		});
	}
});

queryField('findSupervisedPapers', {
	description:
		'The submitted papers of the delegations with a member the caller supervises; empty for anyone else.',
	type: [PaperRef],
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		ctx.mustBeLoggedIn();

		return readableSubmittedPapers({
			ctx,
			conferenceId: args.conferenceId,
			where: await paperOfSupervisedDelegation(ctx)
		});
	}
});

queryField('findAgendaItemPapers', {
	description:
		"The conference's submitted papers on an agenda item (`findIntroductionPapers` has the others), for the paper team and participants alike; the read ability decides which papers each of them gets. FORBIDDEN for anyone without a part in the conference.",
	type: [PaperRef],
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanReadConferencePapers({ ctx, conferenceId: args.conferenceId });
		return readableSubmittedPapers({
			ctx,
			conferenceId: args.conferenceId,
			where: { agendaItemId: { isNotNull: true } }
		});
	}
});

const ReviewerStat = objectType('ReviewerStat', {
	fields: {
		anonymizedName: 'String',
		firstReviews: 'Int',
		totalReviews: 'Int',
		isCurrentUser: 'Boolean'
	}
});

const MyReviewStats = objectType('MyReviewStats', {
	fields: { firstReviews: 'Int', followUpReviews: 'Int', totalReviews: 'Int' }
});

const ReviewedPaper = objectType('ReviewedPaper', {
	fields: {
		paperId: 'ID',
		myLastVerdict: {
			type: paperStatusEnum,
			nullable: true,
			description: "The status the caller's own last review of the paper gave."
		},
		myLastReviewedAt: 'DateTime',
		waitingSince: {
			type: 'DateTime',
			nullable: true,
			description:
				"When the authors handed in the newest version nobody has reviewed yet, after the caller's last review; null when the paper does not wait for a follow-up review."
		}
	}
});

queryField('reviewerLeaderboard', {
	description:
		'Top ten reviewers of a conference, ranked by how often they got to a paper first, under anonymised names. For the paper team only (FORBIDDEN otherwise).',
	type: [ReviewerStat],
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanReviewPapers({ ctx, conferenceId: args.conferenceId });

		return reviewerLeaderboard({ conferenceId: args.conferenceId, callerId: callerUserId(ctx) });
	}
});

queryField('myReviewStats', {
	description:
		"The caller's own review counts. Null rather than an error when they are not on the conference's paper team.",
	type: MyReviewStats,
	nullable: true,
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		const callerId = callerUserId(ctx);
		if (!callerId) return null;

		if (!(await canReviewPapers({ ctx, conferenceId: args.conferenceId }))) return null;

		return reviewStatsOf({ conferenceId: args.conferenceId, callerId });
	}
});

liveQueryField(['paperReview', 'paperVersion'])('myReviewedPapers', {
	description:
		"The papers of a conference the caller sent a review on: first those waiting for a follow-up review (the authors handed in a version after the caller's last review and nobody has reviewed it yet), the longest waiting first, then the others, the most recently reviewed first. For the paper team only (FORBIDDEN otherwise).",
	type: [ReviewedPaper],
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanReviewPapers({ ctx, conferenceId: args.conferenceId });
		return myReviewedPapers({
			conferenceId: args.conferenceId,
			reviewerId: ctx.mustBeLoggedIn().sub
		});
	}
});

queryField('findNextPaperToReview', {
	description:
		"The paper a reviewer should pick up next for an agenda item: one an AI assistant drafted the caller's review for, then never-reviewed submissions, then revisions; the least recently touched within each. NOT_FOUND when none waits for a review. For the paper team only (FORBIDDEN otherwise).",
	type: PaperRef,
	args: { agendaItemId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanReviewAgendaItemPapers({ ctx, agendaItemId: args.agendaItemId });
		const paperId = await nextPaperToReview({
			agendaItemId: args.agendaItemId,
			reviewerId: ctx.mustBeLoggedIn().sub
		});

		return paperId;
	}
});
