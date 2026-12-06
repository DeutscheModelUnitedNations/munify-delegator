<!--
	@component
	A placeholder with the person's value (its name in the team preview), or a link to a reference
	document as a button.
-->
<script lang="ts">
	import type { GuideNode } from '#lib/guide/document';
	import { DOCUMENT_PLACEHOLDERS } from '#lib/documents/schema';
	import { documentViewOf, stringAttr } from './documentView';

	let { node }: { node: GuideNode } = $props();

	const view = documentViewOf();
	const state = $derived(view());
	const name = $derived(DOCUMENT_PLACEHOLDERS.find((candidate) => candidate === node.attrs?.name));
	const documentId = $derived(stringAttr(node.attrs?.documentId));
</script>

{#if node.type === 'documentLink'}
	<button
		type="button"
		class="link link-primary"
		disabled={!state.onOpenLink}
		onclick={() => state.onOpenLink?.(documentId)}
	>
		{stringAttr(node.attrs?.label) || documentId}
	</button>
{:else if name && state.placeholders}
	<!-- a value of several lines (bank details) keeps them -->
	<strong class="whitespace-pre-line">{state.placeholders[name] || '—'}</strong>
{:else if name}
	<span class="badge badge-ghost font-mono">{`{{${name}}}`}</span>
{/if}
