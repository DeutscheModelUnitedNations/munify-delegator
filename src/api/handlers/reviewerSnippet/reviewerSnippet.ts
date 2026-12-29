import { validated } from '#api/services/argSchemas';
import {
	mutationField,
	liveQueryField,
	implementObject,
	implementQuery,
	type ApiContext
} from '#api/rumble';
import { editorDocumentSchema } from '#api/handlers/paper/paperService';
import {
	assertCanCreateReviewerSnippet,
	assertCanUpdateReviewerSnippet,
	registerReviewerSnippetAbilities
} from './reviewerSnippetPermissions';
import {
	createSnippet,
	snippetContentOf,
	snippetMarkdown,
	snippetMarkdownSchema,
	snippetNameSchema,
	updateSnippet
} from './reviewerSnippetService';
import { mcpTool } from '#api/mcp/mcpTool';
import { apiError } from '#api/services/errors';
import { reviewerSnippetPubsub } from '#api/pubsub';
import { m } from '#lib/paraglide/messages';
import { deleteIfAllowed } from '#api/services/authHelper/utils';

registerReviewerSnippetAbilities();

const ReviewerSnippetRef = implementObject({
	table: 'reviewerSnippet',
	fields: (t) => ({
		markdown: t.field({
			description:
				'The text as Markdown: paragraphs, **bold**, *italic*, lists, `> quotes`, line breaks as two spaces before the newline. `{{placeholders}}` stay as written, to be filled in where the snippet is used.',
			type: 'String',
			resolve: ({ parent: snippet }) => snippetMarkdown(snippet.content)
		})
	})
});
implementQuery({ table: 'reviewerSnippet' });

const MARKDOWN_DESCRIPTION =
	'The text as Markdown (paragraphs, **bold**, *italic*, lists, `> quotes`; two spaces before a newline keep a line break, as in a closing). Instead of `content`.';

/** An assistant never decides whether AI assistants may read a snippet; the person does. */
function refuseAssistantSwitch({ ctx, aiReadable }: { ctx: ApiContext; aiReadable: unknown }) {
	if (ctx.mcp && aiReadable != null) {
		throw apiError({ code: 'FORBIDDEN', message: m.snippetAiReadableOnlyInApp() });
	}
}

/** A snippet's text (the editor's document or Markdown) and whether assistants may read it. */
const textArgs = {
	content: { type: 'JSON', nullable: true },
	markdown: { type: 'String', nullable: true, description: MARKDOWN_DESCRIPTION },
	aiReadable: {
		type: 'Boolean',
		nullable: true,
		description: 'Whether AI assistants may read the snippet; off for a new one when left out.'
	}
} as const;

const textArgSchemas = {
	content: editorDocumentSchema.nullish(),
	markdown: snippetMarkdownSchema.nullish()
};

mutationField('createReviewerSnippet', {
	description:
		'Saves a text block the caller reuses in paper reviews, given as `content` or `markdown`: for whoever reviews papers in some conference (`reviewPapers`), FORBIDDEN for anybody else. A name the caller already uses is refused with CONFLICT. `aiReadable` lets AI assistants read it (off by default).',
	type: ReviewerSnippetRef,
	args: { name: 'String', ...textArgs },
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { ...textArgSchemas, name: snippetNameSchema } });
		refuseAssistantSwitch({ ctx, aiReadable: args.aiReadable });
		const { callerId } = await assertCanCreateReviewerSnippet(ctx);
		const content = snippetContentOf(args);
		if (content === undefined) {
			throw apiError({ code: 'INVALID_INPUT', message: m.snippetContentRequired() });
		}
		const id = await createSnippet({
			userId: callerId,
			name: args.name,
			content,
			// what an assistant writes it can read again; otherwise the person decides
			aiReadable: ctx.mcp ? true : (args.aiReadable ?? false)
		});

		return id;
	}
});

mcpTool({
	mutation: 'createReviewerSnippet',
	description:
		"Saves a new text block of the user's own for paper reviews, such as their closing or a paragraph they often write; it is theirs alone and reaches nobody else. `markdown` is the text; `{{placeholders}}` are filled in where it is used. Assistants can read and change the snippet afterwards. Only when the user asks for it. A name they already use answers CONFLICT.",
	textArguments: ['name', 'markdown'],
	appOnlyArguments: ['aiReadable']
});

mutationField('updateReviewerSnippet', {
	description:
		"Changes the given fields of one of the caller's snippets; the others stay as they are, and `null` leaves one alone too. The text comes as `content` or `markdown`, not both. A name the caller already uses is refused with CONFLICT, another's snippet with NOT_FOUND.",
	type: ReviewerSnippetRef,
	args: { id: 'ID', name: { type: 'String', nullable: true }, ...textArgs },
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: { ...textArgSchemas, name: snippetNameSchema.nullish() }
		});
		refuseAssistantSwitch({ ctx, aiReadable: args.aiReadable });
		await assertCanUpdateReviewerSnippet({ ctx, id: args.id });
		// None is ever null in the table: null leaves it as it is, like undefined.
		await updateSnippet({
			id: args.id,
			changes: {
				name: args.name ?? undefined,
				content: snippetContentOf(args),
				aiReadable: args.aiReadable ?? undefined
			}
		});

		return args.id;
	}
});

mcpTool({
	mutation: 'updateReviewerSnippet',
	description:
		"Changes the name or text (`markdown`) of one of the user's own review snippets, those they let AI assistants read (`myReviewerSnippets`); the others answer NOT_FOUND. Only when the user asks for it. A name they already use answers CONFLICT.",
	textArguments: ['name', 'markdown'],
	appOnlyArguments: ['aiReadable'],
	idempotent: true
});

mutationField('deleteReviewerSnippet', {
	description: "Deletes one of the caller's snippets; another's answers NOT_FOUND.",
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await deleteIfAllowed({
			ctx,
			table: 'reviewerSnippet',
			id: args.id,
			options: { message: m.snippetNotFound }
		});
		reviewerSnippetPubsub.removed();

		return true;
	}
});

liveQueryField(['reviewerSnippet'])('myReviewerSnippets', {
	description:
		"The caller's own snippets, by name. To an AI assistant only those the person lets AI assistants read (`aiReadable`), and only in a conference where they review papers.",
	type: [ReviewerSnippetRef],
	resolve: ({ context: ctx }) => {
		const userId = ctx.mustBeLoggedIn().sub;
		// Only the caller's own: a system admin reads everybody's, which are not theirs to use.
		return ctx.guarded.reviewerSnippet.findMany({
			where: { userId },
			orderBy: { name: 'asc' }
		});
	}
});
