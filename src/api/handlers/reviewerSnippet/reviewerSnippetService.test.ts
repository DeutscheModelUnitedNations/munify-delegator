import { describe, expect, it, vi } from 'vitest';

vi.mock('#api/db/db', () => ({ db: {}, schema: {} }));
vi.mock('#api/pubsub', () => ({ reviewerSnippetPubsub: {} }));

const { snippetContentFromMarkdown, snippetContentOf, snippetMarkdown, snippetMarkdownSchema } =
	await import('./reviewerSnippetService');

describe('snippets as Markdown', () => {
	it('keeps the lines of a closing and its placeholders both ways', () => {
		const markdown = 'Mit freundlichen Grüßen,  \nErika Mustermann  \nVorsitz {{Gremium}}';
		const content = snippetContentFromMarkdown(markdown);
		expect(JSON.stringify(content)).toContain('hardBreak');
		expect(snippetMarkdown(content)).toBe(markdown);
	});

	it('reads paragraphs, emphasis, lists and quotes of an editor document', () => {
		const markdown = snippetMarkdown({
			type: 'doc',
			content: [
				{
					type: 'paragraph',
					content: [
						{ type: 'text', text: 'Bitte ergänzen Sie ' },
						{ type: 'text', text: 'Quellen', marks: [{ type: 'bold' }] },
						{ type: 'text', text: ' zu {{Abschnitt}}.' }
					]
				},
				{
					type: 'bulletList',
					content: [
						{
							type: 'listItem',
							content: [{ type: 'paragraph', content: [{ type: 'text', text: 'UN-Berichte' }] }]
						}
					]
				}
			]
		});
		expect(markdown).toContain('**Quellen**');
		expect(markdown).toContain('{{Abschnitt}}');
		expect(markdown).toMatch(/^[-*] UN-Berichte$/m);
	});

	it('answers an empty text for something that is no document', () => {
		expect(snippetMarkdown('nonsense')).toBe('');
	});

	it('refuses an empty text', () => {
		expect(snippetMarkdownSchema.safeParse('   ').success).toBe(false);
		expect(snippetMarkdownSchema.safeParse('Text').success).toBe(true);
	});
});

describe('the text to store', () => {
	const document = { type: 'doc', content: [{ type: 'paragraph' }] };

	it('takes the editor document from the app', () => {
		expect(snippetContentOf({ content: document })).toBe(document);
	});

	it("turns an assistant's Markdown into a document", () => {
		expect(snippetContentOf({ markdown: 'Gut **gemacht**' })).toEqual(
			snippetContentFromMarkdown('Gut **gemacht**')
		);
	});

	it('answers nothing when neither is given', () => {
		expect(snippetContentOf({ content: null, markdown: null })).toBeUndefined();
	});

	it('refuses both at once', () => {
		expect(() => snippetContentOf({ content: document, markdown: 'Text' })).toThrow();
	});
});
