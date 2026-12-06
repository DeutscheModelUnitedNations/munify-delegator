import { describe, expect, it } from 'vitest';
import { compareEditorContentHash, hashEditorContent } from './contentHash';

describe('editor content hash', () => {
	it('matches content whose keys jsonb reordered', async () => {
		const fromEditor = {
			type: 'doc',
			content: [
				{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'bold' }], text: 'Hi' }] }
			]
		};
		// Postgres jsonb orders keys by length, then bytes
		const fromDatabase = {
			type: 'doc',
			content: [
				{ type: 'paragraph', content: [{ text: 'Hi', type: 'text', marks: [{ type: 'bold' }] }] }
			]
		};
		expect(
			await compareEditorContentHash({
				content: fromEditor,
				hash: await hashEditorContent(fromDatabase)
			})
		).toBe(true);
	});

	it('tells different content apart', async () => {
		expect(
			await compareEditorContentHash({
				content: { type: 'doc', content: [] },
				hash: await hashEditorContent({ type: 'doc' })
			})
		).toBe(false);
	});
});
