<!--
	@component
	A section of a document while its condition holds, with its title.
-->
<script lang="ts">
	import type { GuideNode } from '#lib/guide/document';
	import type { Snippet } from 'svelte';
	import { documentViewOf, showsIn, stringAttr } from './documentView';

	/** The section's content, rendered by `DocumentNodes`. */
	let { node, children }: { node: GuideNode; children: Snippet } = $props();

	const view = documentViewOf();
	const title = $derived(stringAttr(node.attrs?.title));
</script>

{#if showsIn({ state: view(), condition: node.attrs?.condition })}
	<section class="document-view-section">
		{#if title}<h3>{title}</h3>{/if}
		{@render children()}
	</section>
{/if}
