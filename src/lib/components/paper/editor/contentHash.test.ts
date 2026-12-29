import { afterEach, describe, expect, it, vi } from 'vitest';
import { logger } from '#lib/logger';
import { compareEditorContentHash, hashEditorContent } from './contentHash';

describe('editor content hash', () => {
	afterEach(() => {
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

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

	it('hashes and compares in a browser without WebAssembly (#898)', async () => {
		vi.stubGlobal('WebAssembly', undefined);
		const content = { type: 'doc', content: [] };
		const hash = await hashEditorContent(content);
		expect(hash).toMatch(/^[0-9a-f]{64}$/);
		expect(await compareEditorContentHash({ content, hash })).toBe(true);
		expect(await compareEditorContentHash({ content: { type: 'doc' }, hash })).toBe(false);
	});

	it('takes content it cannot hash as changed, so it stays savable', async () => {
		const warn = vi.spyOn(logger, 'warn').mockImplementation(() => {});
		const content = { type: 'doc' };
		const hash = await hashEditorContent(content);
		vi.spyOn(crypto.subtle, 'digest').mockRejectedValue(new Error('unavailable'));
		expect(await compareEditorContentHash({ content, hash })).toBe(false);
		expect(warn).toHaveBeenCalledOnce();
	});
});
