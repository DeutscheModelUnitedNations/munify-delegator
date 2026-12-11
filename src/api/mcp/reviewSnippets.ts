import { z } from 'zod';
import { placeholdersInText } from '#lib/helpers/snippetPlaceholders';
import type { AppLinks } from './appLinks';

/**
 * `review_snippets`: the caller's own text blocks for paper reviews that they let AI assistants
 * read (`aiReadable`), as Markdown with the placeholders each one has. Which snippet is meant for
 * what (a closing, a standard paragraph) is the snippet's name: the assistant's skill decides.
 * The rules see to it that no other snippet arrives (`registerReviewerSnippetAbilities`).
 */

export const REVIEW_SNIPPETS_QUERY = `query ReviewSnippets {
	myReviewerSnippets { id name markdown aiReadable updatedAt }
}`;

export const reviewSnippetsDataSchema = z.object({
	myReviewerSnippets: z.array(
		z.object({
			id: z.string(),
			name: z.string(),
			markdown: z.string(),
			aiReadable: z.boolean(),
			updatedAt: z.string()
		})
	)
});

type ReviewSnippetsData = z.infer<typeof reviewSnippetsDataSchema>;

const NOTE =
	"These are the snippets the user lets AI assistants read; others exist only in the app. Their text is the user's own wording: keep it, fill in each {{placeholder}} and adapt it only as far as the paper needs. A placeholder you cannot fill must not reach a draft: ask the user. Change a snippet (updateReviewerSnippet) or save a new one (createReviewerSnippet) only when the user asks for it. Which snippets AI assistants may read is decided on the snippets page (`snippetsUrl`).";

/** The readable snippets by name, each with its text as Markdown and its placeholders. */
export function reviewSnippets({ data, links }: { data: ReviewSnippetsData; links?: AppLinks }) {
	const snippets = data.myReviewerSnippets
		// the rules only answer readable ones; this keeps it so should they ever answer more
		.filter((snippet) => snippet.aiReadable)
		.map((snippet) => ({
			snippetId: snippet.id,
			name: snippet.name,
			markdown: snippet.markdown,
			placeholders: placeholdersInText(snippet.markdown),
			updatedAt: snippet.updatedAt
		}));
	return { snippets, snippetsUrl: links?.snippets(), note: NOTE };
}
