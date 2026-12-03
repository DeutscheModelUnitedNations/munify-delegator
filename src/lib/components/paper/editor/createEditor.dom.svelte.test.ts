import { describe, expect, it } from 'vitest';
import { flushSync } from 'svelte';
import { get } from 'svelte/store';
import Document from '@tiptap/extension-document';
import Paragraph from '@tiptap/extension-paragraph';
import Text from '@tiptap/extension-text';
import { createEditor } from './createEditor';

const options = { extensions: [Document, Paragraph, Text], content: '<p>Text</p>' };

describe('createEditor', () => {
	// #626: leaving a paper removed the focused editor while Svelte ran a block; the transaction its
	// `blur` dispatched wrote the `$editor` subscription there and Svelte threw.
	it('writes no state while Svelte evaluates, when a transaction comes in the middle', () => {
		const store = createEditor(options);
		const seen = $state({ notified: 0 });
		const unsubscribe = store.subscribe(() => seen.notified++);
		const editor = get(store);
		const before = seen.notified;

		const cleanup = $effect.root(() => {
			const evaluated = $derived.by(() => {
				editor.commands.insertContent(' more');
				return true;
			});
			$effect(() => {
				expect(evaluated).toBe(true);
			});
		});
		expect(() => flushSync()).not.toThrow();
		cleanup();
		unsubscribe();
		expect(seen.notified).toBe(before);
	});

	it('tells subscribers about changes a microtask later, once for several', async () => {
		const store = createEditor(options);
		let notified = 0;
		const unsubscribe = store.subscribe(() => notified++);
		const editor = get(store);
		const before = notified;

		editor.commands.insertContent(' one');
		editor.commands.insertContent(' two');
		expect(notified).toBe(before);
		await Promise.resolve();
		expect(notified).toBe(before + 1);
		unsubscribe();
	});

	it('tells nobody once unsubscribed, and destroys the editor', async () => {
		const store = createEditor(options);
		let notified = 0;
		const unsubscribe = store.subscribe(() => notified++);
		const editor = get(store);
		const before = notified;

		editor.commands.insertContent(' late');
		unsubscribe();
		await Promise.resolve();
		expect(notified).toBe(before);
		expect(editor.isDestroyed).toBe(true);
	});
});
