<script lang="ts">
	import type { EditorOptions } from '@tiptap/core';
	import CommonEditor from './CommonEditor.svelte';
	import { getCommonExtensions } from './settings/common.svelte';
	import { OrderedList, BulletList, ListItem } from '@tiptap/extension-list';
	import Placeholder from '@tiptap/extension-placeholder';
	import { UndoRedo } from '@tiptap/extensions';
	import Menu from './menu';
	import { CiteHighlight } from './extensions/CiteHighlight';
	import { m } from '#lib/paraglide/messages';

	interface Props {
		editable?: boolean;
		onQuoteSelection?: (text: string) => void;
	}

	let { editable = false, onQuoteSelection }: Props = $props();

	let settings: Partial<EditorOptions> = {
		extensions: [
			...getCommonExtensions(),
			OrderedList,
			BulletList,
			ListItem,
			UndoRedo,
			Placeholder.configure({
				placeholder: m.editorPlaceholder(),
				showOnlyCurrent: true
			}),
			// "Find in paper" from a review highlights quotes with it
			CiteHighlight
		]
	};
</script>

{#if settings}
	<!-- The text fills its box: the page sets the reading width (paperColumn) -->
	<CommonEditor
		{settings}
		{editable}
		{onQuoteSelection}
		showStats
		additionalClasses="prose prose-sm max-w-none"
	>
		{#snippet fixedMenu(editor)}
			<Menu.Wrapper sticky>
				<Menu.Button
					onClick={() => editor.commands.undo()}
					label={m.undo()}
					icon="ph-arrow-counter-clockwise"
				/>
				<Menu.Button
					onClick={() => editor.commands.redo()}
					label={m.redo()}
					icon="ph-arrow-clockwise"
				/>
				<Menu.Divider />
				<Menu.ToggleButtons {editor} items={['orderedList', 'bulletList']} />

				<Menu.Divider />

				<Menu.ToggleButtons
					{editor}
					items={['bold', 'italic', 'underline', 'superscript', 'subscript']}
				/>
			</Menu.Wrapper>
		{/snippet}
	</CommonEditor>
{/if}
