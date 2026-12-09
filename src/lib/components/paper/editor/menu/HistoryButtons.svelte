<!--
	@component
	Undo and redo for a toolbar built on `createEditorTools`.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import MenuButton from './Button.svelte';
	import type { EditorTools } from './editorTools';

	let { tools }: { tools: EditorTools } = $props();
</script>

<MenuButton
	label={m.undo()}
	icon="arrow-counter-clockwise"
	onClick={() => tools.run((c) => c.undo())}
/>
<MenuButton label={m.redo()} icon="arrow-clockwise" onClick={() => tools.run((c) => c.redo())} />
