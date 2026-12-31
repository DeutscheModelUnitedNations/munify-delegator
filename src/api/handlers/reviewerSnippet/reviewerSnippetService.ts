import { z } from 'zod';
import { db, schema } from '#api/db/db';
import { assertFirstEntryExists } from '#api/services/rows';
import { whereRows } from '#api/db/whereRows';
import { m } from '#lib/paraglide/messages';
import { apiError, isUniqueViolationOn } from '#api/services/errors';
import { reviewerSnippetPubsub } from '#api/pubsub';
import { guideDocumentToMarkdown } from '#api/handlers/guidePage/guideMarkdown';
import { parseReviewDocument } from '#api/handlers/paperReview/reviewNameMask';
import { markdownToReviewDocument } from '#api/handlers/paperReviewDraft/reviewMarkdown';

type SnippetContent = (typeof schema.reviewerSnippet.$inferInsert)['content'];

/** A snippet's name as stored, trimmed; it is what the editor's slash command matches. */
export const snippetNameSchema = z
	.string()
	.trim()
	.min(1, { error: () => m.snippetNameRequired() });

/** The longest snippet an assistant may write as Markdown. */
const MAX_SNIPPET_MARKDOWN_LENGTH = 20_000;

/** A snippet's text as Markdown, as an AI assistant writes it (`createReviewerSnippet`). */
export const snippetMarkdownSchema = z
	.string()
	.trim()
	.min(1, { error: () => m.snippetContentRequired() })
	.max(MAX_SNIPPET_MARKDOWN_LENGTH, {
		error: () => m.snippetContentTooLong({ max: MAX_SNIPPET_MARKDOWN_LENGTH })
	});

/**
 * A snippet's text as Markdown, for AI assistants: paragraphs, emphasis, lists, quotes, line
 * breaks (`  \n`); `{{placeholders}}` stay as they are. Empty for a text that is no document.
 */
export function snippetMarkdown(content: unknown) {
	const document = parseReviewDocument(content);
	return document ? guideDocumentToMarkdown(document).markdown : '';
}

/** The review editor's document for a snippet an assistant wrote as Markdown. */
export function snippetContentFromMarkdown(markdown: string): SnippetContent {
	return markdownToReviewDocument(markdown);
}

/** Turns the unique index on a reviewer's snippet names into a CONFLICT. */
async function refusingTakenName<T>(write: Promise<T>) {
	try {
		return await write;
	} catch (error) {
		if (isUniqueViolationOn({ error, column: 'name' })) {
			throw apiError({ code: 'CONFLICT', message: m.snippetNameTaken() });
		}
		throw error;
	}
}

/** Saves a snippet of the user; a name they already use is refused (CONFLICT). Returns its id. */
export async function createSnippet({
	userId,
	name,
	content,
	aiReadable = false
}: {
	userId: string;
	name: string;
	content: SnippetContent;
	/** Whether AI assistants may read it; off unless the owner (or their assistant) made it. */
	aiReadable?: boolean;
}) {
	const { id } = await refusingTakenName(
		db
			.insert(schema.reviewerSnippet)
			.values({ name, content, userId, aiReadable })
			.returning({ id: schema.reviewerSnippet.id })
			.then(assertFirstEntryExists)
	);
	reviewerSnippetPubsub.created();
	return id;
}

/**
 * Changes the given fields of a snippet; the others stay as they are. A name its owner already
 * uses for another snippet is refused (CONFLICT).
 */
export async function updateSnippet({
	id,
	changes
}: {
	id: string;
	changes: { name?: string; content?: SnippetContent; aiReadable?: boolean };
}) {
	await refusingTakenName(
		db
			.update(schema.reviewerSnippet)
			.set({ ...changes, updatedAt: new Date() })
			.where(whereRows({ table: schema.reviewerSnippet, filter: { id } }))
	);
	reviewerSnippetPubsub.updated(id);
}

/**
 * The text to store: `content` (the editor's document) from the app, `markdown` from an AI
 * assistant; at most one of them. `undefined` when neither is given.
 */
export function snippetContentOf({
	content,
	markdown
}: {
	content?: unknown;
	markdown?: string | null;
}) {
	if (content != null && markdown != null) {
		throw apiError({ code: 'INVALID_INPUT', message: m.snippetContentOrMarkdown() });
	}
	return markdown != null ? snippetContentFromMarkdown(markdown) : (content ?? undefined);
}
