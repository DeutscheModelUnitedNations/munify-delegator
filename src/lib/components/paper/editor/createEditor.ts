import type { EditorOptions } from '@tiptap/core';
import { readable, type Readable } from 'svelte/store';
import { Editor } from 'svelte-tiptap';

/**
 * A TipTap editor as a store that tells its subscribers about each change, like svelte-tiptap's
 * `createEditor`, but a microtask after the transaction instead of inside it. ProseMirror
 * dispatches transactions from DOM events, and some come while Svelte is busy: when a page is torn
 * down, Svelte removes the editor's DOM before the component's teardown runs, the focused editor
 * loses focus, and the transaction its `blur` dispatches would write the `$editor` subscription
 * while Svelte runs a block, which it refuses (`state_unsafe_mutation`, #626). By the microtask the
 * subscription is gone and nothing is written. Several transactions in a row notify once.
 * The last unsubscribe destroys the editor.
 */
export function createEditor(options: Partial<EditorOptions>): Readable<Editor> {
	const editor = new Editor(options);
	return readable(editor, (set) => {
		let subscribed = true;
		let queued = false;
		const notify = () => {
			if (queued) return;
			queued = true;
			queueMicrotask(() => {
				queued = false;
				if (subscribed && !editor.isDestroyed) set(editor);
			});
		};
		editor.on('transaction', notify);
		return () => {
			subscribed = false;
			editor.off('transaction', notify);
			editor.destroy();
		};
	});
}
