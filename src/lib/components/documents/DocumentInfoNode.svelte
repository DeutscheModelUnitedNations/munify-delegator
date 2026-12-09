<!--
	@component
	A text block of a document shown only while its condition holds, read like the text around it;
	the fields inside it go with it.
-->
<script lang="ts">
	import type { GuideNode } from '#lib/guide/document';
	import { infoAttrsSchema } from '#lib/documents/schema';
	import DocumentNodes from './DocumentNodes.svelte';
	import { documentViewOf, showsIn } from './documentView';

	let { node }: { node: GuideNode } = $props();

	const view = documentViewOf();
	const state = $derived(view());
	const parsed = $derived(infoAttrsSchema.safeParse(node.attrs));
	const shown = $derived(parsed.success && showsIn({ state, condition: parsed.data.condition }));
</script>

{#if shown}
	<DocumentNodes nodes={node.content} />
{/if}
