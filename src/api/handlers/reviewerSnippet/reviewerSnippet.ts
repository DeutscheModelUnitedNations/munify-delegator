import { db } from '#api/db/db';
import { editorDocumentSchema } from '#api/handlers/paper/paperService';
import { object, query, schemaBuilder, type ApiContext } from '#api/rumble';
import { assertFindFirstExists } from '@m1212e/rumble';
import {
	assertCanCreateReviewerSnippet,
	assertCanUpdateReviewerSnippet,
	registerReviewerSnippetAbilities
} from './reviewerSnippetPermissions';
import {
	createSnippet,
	snippetContentFromMarkdown,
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

const ReviewerSnippetRef = object({
	table: 'reviewerSnippet',
	adjust: (t) => ({
		markdown: t.field({
			description:
				'The text as Markdown: paragraphs, **bold**, *italic*, lists, `> quotes`, line breaks as two spaces before the newline. `{{placeholders}}` stay as written, to be filled in where the snippet is used.',
			type: 'String',
			resolve: (snippet) => snippetMarkdown(snippet.content)
		})
	})
});
query({ table: 'reviewerSnippet' });

/**
 * The text to store: `content` (the editor's document) from the app, `markdown` from an AI
 * assistant; exactly one of them on create, at most one on update.
 */
function snippetContent({ content, markdown }: { content?: unknown; markdown?: string | null }) {
	if (content != null && markdown != null) {
		throw apiError({ code: 'INVALID_INPUT', message: m.snippetContentOrMarkdown() });
	}
	return markdown != null ? snippetContentFromMarkdown(markdown) : (content ?? undefined);
}

const MARKDOWN_DESCRIPTION =
	'The text as Markdown (paragraphs, **bold**, *italic*, lists, `> quotes`; two spaces before a newline keep a line break, as in a closing). Instead of `content`.';

/** An assistant never decides whether AI assistants may read a snippet; the person does. */
function refuseAssistantSwitch({ ctx, aiReadable }: { ctx: ApiContext; aiReadable: unknown }) {
	if (ctx.mcp && aiReadable != null) {
		throw apiError({ code: 'FORBIDDEN', message: m.snippetAiReadableOnlyInApp() });
	}
}

/** The snippet with this id, as far as the caller may read it. */
const readableSnippet = async ({ ctx, id }: { ctx: ApiContext; id: string }) =>
	(await ctx.abilities.reviewerSnippet.filter('read')).merge({ where: { id } }).query.single;

schemaBuilder.mutationFields((t) => {
	/** A snippet's text (the editor's document or Markdown) and whether assistants may read it. */
	const textArgs = () => ({
		content: t.arg({ type: 'JSON' }).validate(editorDocumentSchema.nullish()),
		markdown: t.arg
			.string({ description: MARKDOWN_DESCRIPTION })
			.validate(snippetMarkdownSchema.nullish()),
		aiReadable: t.arg.boolean({
			description: 'Whether AI assistants may read the snippet; off for a new one when left out.'
		})
	});

	return {
		createReviewerSnippet: t.drizzleField({
			description:
				'Saves a text block the caller reuses in paper reviews, given as `content` or `markdown`: for whoever reviews papers in some conference (`reviewPapers`), FORBIDDEN for anybody else. A name the caller already uses is refused with CONFLICT. `aiReadable` lets AI assistants read it (off by default).',
			type: ReviewerSnippetRef,
			args: {
				name: t.arg.string({ required: true }).validate(snippetNameSchema),
				...textArgs()
			},
			extensions: mcpTool({
				description:
					"Saves a new text block of the user's own for paper reviews, such as their closing or a paragraph they often write; it is theirs alone and reaches nobody else. `markdown` is the text; `{{placeholders}}` are filled in where it is used. Assistants can read and change the snippet afterwards. Only when the user asks for it. A name they already use answers CONFLICT.",
				textArguments: ['name', 'markdown'],
				appOnlyArguments: ['aiReadable']
			}),
			resolve: async (query, _root, args, ctx) => {
				refuseAssistantSwitch({ ctx, aiReadable: args.aiReadable });
				const { callerId } = await assertCanCreateReviewerSnippet(ctx);
				const content = snippetContent(args);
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

				return db.query.reviewerSnippet
					.findFirst(query(await readableSnippet({ ctx, id })))
					.then(assertFindFirstExists);
			}
		}),

		updateReviewerSnippet: t.drizzleField({
			description:
				"Changes the given fields of one of the caller's snippets; the others stay as they are, and `null` leaves one alone too. The text comes as `content` or `markdown`, not both. A name the caller already uses is refused with CONFLICT, another's snippet with NOT_FOUND.",
			type: ReviewerSnippetRef,
			args: {
				id: t.arg.id({ required: true }),
				name: t.arg.string().validate(snippetNameSchema.nullish()),
				...textArgs()
			},
			extensions: mcpTool({
				description:
					"Changes the name or text (`markdown`) of one of the user's own review snippets, those they let AI assistants read (`myReviewerSnippets`); the others answer NOT_FOUND. Only when the user asks for it. A name they already use answers CONFLICT.",
				textArguments: ['name', 'markdown'],
				appOnlyArguments: ['aiReadable'],
				idempotent: true
			}),
			resolve: async (query, _root, args, ctx) => {
				refuseAssistantSwitch({ ctx, aiReadable: args.aiReadable });
				await assertCanUpdateReviewerSnippet({ ctx, id: args.id });
				// None is ever null in the table: null leaves it as it is, like undefined.
				await updateSnippet({
					id: args.id,
					changes: {
						name: args.name ?? undefined,
						content: snippetContent(args),
						aiReadable: args.aiReadable ?? undefined
					}
				});

				return db.query.reviewerSnippet
					.findFirst(query(await readableSnippet({ ctx, id: args.id })))
					.then(assertFindFirstExists);
			}
		}),

		deleteReviewerSnippet: t.field({
			description: "Deletes one of the caller's snippets; another's answers NOT_FOUND.",
			type: 'Boolean',
			args: { id: t.arg.id({ required: true }) },
			resolve: async (_root, args, ctx) => {
				await deleteIfAllowed({
					ctx,
					table: 'reviewerSnippet',
					id: args.id,
					options: { message: m.snippetNotFound }
				});
				reviewerSnippetPubsub.removed();

				return true;
			}
		})
	};
});

schemaBuilder.queryFields((t) => ({
	myReviewerSnippets: t.drizzleField({
		description:
			"The caller's own snippets, by name. To an AI assistant only those the person lets AI assistants read (`aiReadable`), and only in a conference where they review papers.",
		type: [ReviewerSnippetRef],
		resolve: async (query, _root, _args, ctx) => {
			const userId = ctx.mustBeLoggedIn().sub;
			// Only the caller's own: a system admin reads everybody's, which are not theirs to use.
			return db.query.reviewerSnippet.findMany(
				query({
					...(await ctx.abilities.reviewerSnippet.filter('read')).merge({ where: { userId } }).query
						.many,
					orderBy: { name: 'asc' }
				})
			);
		}
	})
}));
