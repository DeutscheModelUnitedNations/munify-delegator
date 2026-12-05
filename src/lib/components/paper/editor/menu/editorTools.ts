import type { ChainedCommands, Editor } from '@tiptap/core';
import { promptDialog } from '#lib/state/dialogs.svelte.js';

export type ChainAction = (chain: ChainedCommands) => ChainedCommands;
export type EditorTools = ReturnType<typeof createEditorTools>;

/**
 * What a toolbar does with the editor `getEditor` answers (undefined until it is mounted): run a
 * command chain with the focus back in the text, ask whether a mark or node is active, and set or
 * remove the link at the cursor after asking for its address.
 */
export function createEditorTools(getEditor: () => Editor | undefined) {
	const run = (action: ChainAction) => {
		const editor = getEditor();
		return editor ? action(editor.chain().focus()).run() : undefined;
	};
	const isActive = (name: string, attrs?: Record<string, unknown>) =>
		getEditor()?.isActive(name, attrs) ?? false;

	async function setLink({ title, text }: { title: string; text: string }) {
		const current = getEditor()?.getAttributes('link').href;
		const href = await promptDialog({
			title,
			text,
			initialValue: typeof current === 'string' ? current : 'https://'
		});
		if (href === null) return;
		if (href.trim() === '') run((chain) => chain.extendMarkRange('link').unsetLink());
		else run((chain) => chain.extendMarkRange('link').setLink({ href: href.trim() }));
	}

	return { run, isActive, setLink };
}
