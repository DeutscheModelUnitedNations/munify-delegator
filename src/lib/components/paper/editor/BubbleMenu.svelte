<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import type { Editor } from '@tiptap/core';
	import { BubbleMenuPlugin, type BubbleMenuPluginProps } from '@tiptap/extension-bubble-menu';
	import { createSelectionAnchor } from './selectionAnchor';

	/**
	 * svelte-tiptap's `BubbleMenu`, positioned by `createSelectionAnchor`: TipTap's own positioning
	 * throws when it measures the selection while the DOM lags behind the document (#753).
	 */
	interface Props {
		editor: Editor;
		shouldShow?: BubbleMenuPluginProps['shouldShow'];
		pluginKey?: string;
		children?: Snippet;
	}

	let { editor, shouldShow = null, pluginKey = 'BubbleMenu', children }: Props = $props();

	let element: HTMLElement;

	onMount(() => {
		element.style.visibility = 'hidden';
		element.style.position = 'absolute';
		const key = pluginKey;
		editor.registerPlugin(
			BubbleMenuPlugin({
				pluginKey: key,
				editor,
				element,
				shouldShow,
				updateDelay: 250,
				getReferencedVirtualElement: createSelectionAnchor(editor)
			})
		);
		// Removing the plugin (or destroying the editor) hides the menu, which takes the element out
		// of the page wherever TipTap put it.
		return () => {
			if (!editor.isDestroyed) editor.unregisterPlugin(key);
		};
	});
</script>

<div bind:this={element} style="visibility: hidden;">
	{@render children?.()}
</div>
