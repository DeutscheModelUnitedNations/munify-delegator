import { validated, toDate } from '#api/services/argSchemas';
import {
	mutationField,
	liveQueryField,
	implementObject,
	objectType,
	databaseEnum,
	type ApiContext
} from '#api/rumble';
import { z } from 'zod';
import { editorDocumentSchema } from '#api/handlers/paper/paperService';
import { mcpTool } from '#api/mcp/mcpTool';
import { assertCanReviewPapers } from '../paper/paperPermissions';
import { assertCanReviewPaper } from '../paperReview/paperReviewPermissions';
import {
	noReviewArgsSchema,
	noReviewReasonSchema,
	reviewVerdictSchema
} from '../paperReview/paperReviewService';
import { registerPaperReviewDraftAbilities } from './paperReviewDraftPermissions';
import {
	deleteReviewDraft,
	reviewDraftLink,
	reviewDraftMarkdownSchema,
	saveAssistantReviewDraft,
	saveReviewDraft
} from './paperReviewDraftService';
import { reviewDraftsInProgress } from './reviewDraftsInProgress';

registerPaperReviewDraftAbilities();

const PaperReviewDraftRef = implementObject({ table: 'paperReviewDraft' });
const paperStatusEnum = databaseEnum('paperStatus');
const noReviewReasonEnum = databaseEnum('paperNoReviewReason');

/** The reason arguments of a draft proposing to send the paper back without feedback. */
const noReviewArgs = {
	noReviewReason: {
		type: noReviewReasonEnum,
		nullable: true,
		description:
			'With `statusAfter: NOT_REVIEWED` only: why the paper should get no feedback. DUPLICATE (handed in twice; name the copy that counts in `duplicateOfPaperId`), WRONG_AGENDA_ITEM, WRONG_PAPER_TYPE, NOT_REVIEWABLE (empty, unfinished, a placeholder), DIPLOMATIC_CODE (breaks the diplomatic code of conduct); OTHER only when none fits. The comment says what exactly was wrong.'
	},
	duplicateOfPaperId: {
		type: 'ID',
		nullable: true,
		description:
			'With `noReviewReason: DUPLICATE` only: the paper of the same delegation that counts instead.'
	}
} as const;

/** The reason the arguments name, in the draft's columns. */
const draftNoReview = (args: {
	noReviewReason?: z.output<typeof noReviewReasonSchema> | null;
	duplicateOfPaperId?: string | null;
}) => ({
	noReviewReason: args.noReviewReason ?? null,
	duplicateOfPaperId: args.duplicateOfPaperId ?? null
});

/** Who writes: an AI assistant over MCP, or the reviewer in the app. */
const writtenBy = (ctx: ApiContext): 'MCP' | 'UI' => (ctx.mcp ? 'MCP' : 'UI');

const OVERWRITE_DESCRIPTION =
	"For an assistant only: once the reviewer edited the draft in the app, replacing or deleting it answers CONFLICT unless this is true. The server does not ask the reviewer, so set it only after they agreed. After a replacement the draft is the assistant's again, and later changes need no flag until the reviewer edits it in the app.";

const SavedPaperReviewDraft = objectType('SavedPaperReviewDraft', {
	fields: {
		draftId: 'String',
		paperVersion: {
			type: 'Int',
			description: 'The version of the paper the draft was written for.'
		},
		link: {
			type: 'String',
			description: "Opens the paper with the draft in the reviewer's review editor."
		},
		unmatchedQuotes: {
			type: ['String'],
			description:
				'The quotes (`>` lines) that do not stand word for word in one paragraph of that version, so "Find in paper" will not find them. A warning: the draft is saved all the same.'
		}
	}
});

/**
 * What one save from the review editor wrote: its own revision, not whatever the draft is by the
 * time the answer is built, so another tab saving right after cannot pass as this editor's save.
 */
const PaperReviewDraftSave = objectType('PaperReviewDraftSave', {
	fields: {
		updatedAt: {
			type: 'DateTime',
			description: 'The revision this save wrote, for the next save to name as `expectedUpdatedAt`.'
		},
		paperVersion: {
			type: 'Int',
			description: 'The version of the paper the draft was written for.'
		}
	}
});

mutationField('upsertPaperReviewDraft', {
	description:
		"Writes the caller's review draft of a paper, replacing the one there is: a review prepared for the reviewer, who reads it in the review editor, changes it and sends it there. A draft is the reviewer's alone. It does not reach the paper's authors, sends no mail, changes no status and counts as no review; it can only be sent in the app. `content` is Markdown: paragraphs, **bold**, *italic*, lists, `##` headings and `> quotes`. A quote is taken literally, one paragraph each, and should be the paper's exact words so that \"Find in paper\" finds it; the answer lists those it would not find. For whoever may review the paper (NOT_FOUND otherwise), CONFLICT for a paper that is still a draft.",
	type: SavedPaperReviewDraft,
	args: {
		paperId: 'ID',
		content: { type: 'String', description: 'The review as Markdown.' },
		statusAfter: {
			type: paperStatusEnum,
			description:
				'The verdict to propose: ACCEPTED, CHANGES_REQUESTED, or NOT_REVIEWED to send the paper back without feedback (with `noReviewReason`; only for a paper that cannot be reviewed as it is, never for a weak one).'
		},
		...noReviewArgs,
		overwriteAppEdits: { type: 'Boolean', nullable: true, description: OVERWRITE_DESCRIPTION },
		alongsideOtherDrafts: {
			type: 'Boolean',
			nullable: true,
			description:
				'When another reviewer is already working on a review of the paper (a draft of its current version) and the caller has no draft of it yet, the call answers CONFLICT and writes nothing, so that two people do not review the same paper. Tell the user and set this to true only once they want a draft all the same.'
		}
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: { content: reviewDraftMarkdownSchema, statusAfter: reviewVerdictSchema },
			whole: noReviewArgsSchema({
				verdictKey: 'statusAfter',
				commentKey: 'content',
				complete: true
			})
		});
		const { reviewerId } = await assertCanReviewPaper({ ctx, paperId: args.paperId });
		const saved = await saveAssistantReviewDraft({
			paperId: args.paperId,
			reviewerId,
			markdown: args.content,
			statusAfter: args.statusAfter,
			noReview: draftNoReview(args),
			overwriteAppEdits: args.overwriteAppEdits ?? false,
			alongsideOtherDrafts: args.alongsideOtherDrafts ?? false
		});
		return {
			draftId: saved.id,
			paperVersion: saved.paperVersion,
			link: reviewDraftLink({
				origin: ctx.requestUrl().origin,
				conferenceId: saved.conferenceId,
				paperId: args.paperId
			}),
			unmatchedQuotes: saved.unmatchedQuotes
		};
	}
});

mcpTool({ mutation: 'upsertPaperReviewDraft', textArguments: ['content'], idempotent: true });

mutationField('savePaperReviewDraft', {
	description:
		"Saves the caller's review draft of a paper as the review editor holds it, creating it on the first change; a draft written by an assistant keeps the version it was written for. CONFLICT when the draft changed since the editor saw it (`expectedUpdatedAt`) or the paper is still a draft. For whoever may review the paper (NOT_FOUND otherwise).",
	type: PaperReviewDraftSave,
	args: {
		paperId: 'ID',
		comments: 'JSON',
		statusAfter: paperStatusEnum,
		...noReviewArgs,
		expectedUpdatedAt: {
			type: 'DateTime',
			nullable: true,
			description:
				'The `updatedAt` of the draft as the editor last loaded or saved it; null when it saw none.'
		},
		paperVersion: {
			type: 'Int',
			nullable: true,
			description:
				"The paper version the editor's text was written for; the draft is stored for it. The latest when null."
		}
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: { comments: editorDocumentSchema, statusAfter: reviewVerdictSchema },
			whole: noReviewArgsSchema({
				verdictKey: 'statusAfter',
				commentKey: 'comments',
				complete: false
			})
		});
		const { reviewerId } = await assertCanReviewPaper({ ctx, paperId: args.paperId });
		const saved = await saveReviewDraft({
			paperId: args.paperId,
			reviewerId,
			comments: args.comments,
			statusAfter: args.statusAfter,
			noReview: draftNoReview(args),
			by: writtenBy(ctx),
			expected: { updatedAt: toDate(args.expectedUpdatedAt ?? undefined) ?? null },
			writtenFor: args.paperVersion ?? undefined
		});
		return { updatedAt: saved.updatedAt, paperVersion: saved.version };
	}
});

mutationField('deletePaperReviewDraft', {
	description:
		"Deletes the caller's review draft of a paper; false when there was none. An assistant deleting a draft the reviewer edited in the app needs `overwriteAppEdits` (CONFLICT otherwise). For whoever may review the paper (NOT_FOUND otherwise).",
	type: 'Boolean',
	args: {
		paperId: 'ID',
		overwriteAppEdits: { type: 'Boolean', nullable: true, description: OVERWRITE_DESCRIPTION }
	},
	resolve: async ({ args, context: ctx }) => {
		const { reviewerId } = await assertCanReviewPaper({ ctx, paperId: args.paperId });
		return deleteReviewDraft({
			paperId: args.paperId,
			reviewerId,
			by: writtenBy(ctx),
			overwriteAppEdits: args.overwriteAppEdits ?? false
		});
	}
});

mcpTool({ mutation: 'deletePaperReviewDraft' });

/**
 * Another reviewer's draft of a paper's current version, as every reviewer of the conference sees
 * it: who and since when, to the full hour. Never its text, verdict or who wrote it (the reviewer
 * or an assistant).
 */
/** Not each change of a draft: that would tell the rhythm another reviewer writes in. */
const DRAFTS_COMING_AND_GOING = { table: 'paperReviewDraft', on: ['created', 'removed'] } as const;

const ReviewDraftInProgress = objectType('ReviewDraftInProgress', {
	fields: {
		paperId: 'ID',
		reviewerId: 'ID',
		reviewerGivenName: 'String',
		reviewerFamilyName: 'String',
		startedAt: {
			type: 'DateTime',
			description: 'When the reviewer began the draft, cut to the full hour.'
		},
		lastChangedAt: {
			type: 'DateTime',
			description: 'When the draft was last changed, cut to the full hour.'
		}
	}
});

liveQueryField([DRAFTS_COMING_AND_GOING, 'paperVersion'])('reviewDraftsInProgress', {
	description:
		"Who else is working on a review: the other reviewers' drafts of the current version of a conference's papers (or of one paper), the earliest started first, so that two reviewers do not review the same paper. Times are cut to the full hour; the draft's text, verdict and whether an assistant wrote it are never told. Not live for every change of a draft: drafts coming and going and new paper versions refresh it. For whoever reviews the conference's papers (FORBIDDEN otherwise).",
	type: [ReviewDraftInProgress],
	args: {
		conferenceId: 'ID',
		paperId: { type: 'ID', nullable: true, description: 'Only the drafts of this paper.' }
	},
	resolve: async ({ args, context: ctx }) => {
		await assertCanReviewPapers({ ctx, conferenceId: args.conferenceId });
		return reviewDraftsInProgress({
			conferenceId: args.conferenceId,
			paperId: args.paperId ?? undefined,
			callerId: ctx.mustBeLoggedIn().sub
		});
	}
});

liveQueryField(['paperReviewDraft'])('myPaperReviewDraft', {
	description:
		"The caller's own review draft of a paper as the only item, empty when there is none. Nobody reads another's draft.",
	type: [PaperReviewDraftRef],
	args: { paperId: 'ID' },
	resolve: ({ args, context: ctx }) =>
		ctx.guarded.paperReviewDraft.findMany({
			where: { paperId: args.paperId, reviewerId: ctx.mustBeLoggedIn().sub }
		})
});

liveQueryField(['paperReviewDraft'])('myPaperReviewDrafts', {
	description: "The caller's own review drafts of a conference's papers, newest first.",
	type: [PaperReviewDraftRef],
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) =>
		ctx.guarded.paperReviewDraft.findMany({
			where: {
				reviewerId: ctx.mustBeLoggedIn().sub,
				paper: { delegation: { conferenceId: args.conferenceId } }
			},
			orderBy: { updatedAt: 'desc' }
		})
});
