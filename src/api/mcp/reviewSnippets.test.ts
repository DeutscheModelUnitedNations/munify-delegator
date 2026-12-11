import { buildClientSchema } from 'graphql';
import { describe, expect, it } from 'vitest';
import { schema as introspection } from '#lib/api/rumbleClient/schema';
import { classifyField } from './classification';
import { createAppLinks } from './appLinks';
import { REVIEW_SNIPPETS_QUERY, reviewSnippets, reviewSnippetsDataSchema } from './reviewSnippets';
import { checkedQuery } from './toolResults';

const data = reviewSnippetsDataSchema.parse({
	myReviewerSnippets: [
		{
			id: 's1',
			name: 'Signatur',
			markdown: 'Mit freundlichen Grüßen,  \nErika Mustermann  \nVorsitz {{Gremium}}',
			aiReadable: true,
			updatedAt: '2026-12-01T10:00:00.000Z'
		},
		{
			id: 's2',
			name: 'Privat',
			markdown: 'Nur für mich',
			aiReadable: false,
			updatedAt: '2026-12-01T10:00:00.000Z'
		}
	]
});

describe('reviewSnippets', () => {
	const answer = reviewSnippets({
		data,
		links: createAppLinks({ origin: 'https://delegator.example', conferenceId: 'c1' })
	});

	it('answers only the snippets AI assistants may read, with their placeholders', () => {
		expect(answer.snippets).toEqual([
			{
				snippetId: 's1',
				name: 'Signatur',
				markdown: 'Mit freundlichen Grüßen,  \nErika Mustermann  \nVorsitz {{Gremium}}',
				placeholders: ['Gremium'],
				updatedAt: '2026-12-01T10:00:00.000Z'
			}
		]);
	});

	it('links the page where the person decides what assistants may read', () => {
		expect(answer.snippetsUrl).toBe('https://delegator.example/dashboard/c1/paperhub/snippets');
	});

	it('asks a schema-valid query whose text an assistant may see', () => {
		expect(() =>
			checkedQuery({
				schema: buildClientSchema(introspection),
				query: REVIEW_SNIPPETS_QUERY,
				variables: {}
			})
		).not.toThrow();
		for (const field of ['name', 'markdown', 'aiReadable']) {
			expect(classifyField({ typeName: 'Reviewersnippet', fieldName: field })).toBe('visible');
		}
		expect(classifyField({ typeName: 'Reviewersnippet', fieldName: 'content' })).toBe('redacted');
	});
});
