<!--
	@component
	Bold, italic and underline for a toolbar built on `createEditorTools`.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import MenuButton from './Button.svelte';
	import type { EditorTools } from './editorTools';

	let { tools }: { tools: EditorTools } = $props();
</script>

<MenuButton
	label={m.bold()}
	icon="text-b"
	active={tools.isActive('bold')}
	onClick={() => tools.run((c) => c.toggleBold())}
/>
<MenuButton
	label={m.italic()}
	icon="text-italic"
	active={tools.isActive('italic')}
	onClick={() => tools.run((c) => c.toggleItalic())}
/>
<MenuButton
	label={m.underline()}
	icon="text-underline"
	active={tools.isActive('underline')}
	onClick={() => tools.run((c) => c.toggleUnderline())}
/>
