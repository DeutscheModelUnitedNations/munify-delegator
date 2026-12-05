<script lang="ts">
	import type { GuideNode } from '#lib/guide/document';
	import GuideText from '#lib/components/guide/nodes/GuideText.svelte';
	import GuideBasicBlock from '#lib/components/guide/nodes/GuideBasicBlock.svelte';
	import DocumentNodes from './DocumentNodes.svelte';
	import DocumentSectionNode from './DocumentSectionNode.svelte';
	import DocumentFieldNode from './DocumentFieldNode.svelte';
	import DocumentInlineNode from './DocumentInlineNode.svelte';

	/**
	 * Renders a document's nodes for the person filling it in (`DocumentView`): text as in the
	 * guide, sections and fields only while their conditions hold, placeholders with the person's
	 * values, links to reference documents as buttons.
	 */
	let { nodes }: { nodes: readonly GuideNode[] | undefined } = $props();
</script>

{#each nodes ?? [] as node, index (index)}
	{#if node.type === 'hardBreak'}
		<br />
	{:else if node.type === 'horizontalRule'}
		<hr />
	{:else if node.type === 'text'}
		<GuideText {node} />
	{:else if node.type === 'documentSection'}
		<DocumentSectionNode {node}><DocumentNodes nodes={node.content} /></DocumentSectionNode>
	{:else if node.type === 'documentField'}
		<DocumentFieldNode {node} />
	{:else if node.type === 'placeholder' || node.type === 'documentLink'}
		<DocumentInlineNode {node} />
	{:else}
		<GuideBasicBlock {node}>
			{#if node.content}<DocumentNodes nodes={node.content} />{/if}
		</GuideBasicBlock>
	{/if}
{/each}
