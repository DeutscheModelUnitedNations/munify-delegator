<!--
	@component
	Headings (levels 2 to 4), lists and quotes for a toolbar built on `createEditorTools`.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import MenuButton from './Button.svelte';
	import type { EditorTools } from './editorTools';

	let { tools }: { tools: EditorTools } = $props();

	const HEADING_ICONS = { 2: 'text-h-two', 3: 'text-h-three', 4: 'text-h-four' } as const;
</script>

{#each [2, 3, 4] as const as level (level)}
	<MenuButton
		label={m.guideEditorHeading({ level })}
		icon={HEADING_ICONS[level]}
		active={tools.isActive('heading', { level })}
		onClick={() => tools.run((c) => c.toggleHeading({ level }))}
	/>
{/each}
<MenuButton
	label={m.bulletList()}
	icon="list-bullets"
	active={tools.isActive('bulletList')}
	onClick={() => tools.run((c) => c.toggleBulletList())}
/>
<MenuButton
	label={m.orderedList()}
	icon="list-numbers"
	active={tools.isActive('orderedList')}
	onClick={() => tools.run((c) => c.toggleOrderedList())}
/>
<MenuButton
	label={m.guideEditorQuote()}
	icon="quotes"
	active={tools.isActive('blockquote')}
	onClick={() => tools.run((c) => c.toggleBlockquote())}
/>
