<!--
	@component
	One document of the flow: why it is to be signed again, if it is, and the signing itself.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import type { DocumentFacts } from '#lib/documents/conditions';
	import type { DocumentPlaceholderValues } from '#lib/documents/fingerprint';
	import DocumentSigning from './DocumentSigning.svelte';
	import type { DocumentToSign } from './documentsToSign';

	interface Props {
		document: DocumentToSign;
		facts: DocumentFacts;
		placeholders: DocumentPlaceholderValues;
		/** Whether what the person does is kept (not while impersonated). */
		recorded: boolean;
		onOpenLink: (documentId: string) => void;
	}

	let { document, facts, placeholders, recorded, onOpenLink }: Props = $props();
</script>

{#if document.invalidated}
	<p role="status" class="alert alert-warning alert-soft mb-4">
		<i aria-hidden="true" class="ph-duotone ph-arrows-clockwise text-xl"></i>
		{document.invalidated.invalidatedReason === 'DETAILS_CHANGED'
			? m.documentResignDetails()
			: m.documentResignVersion()}
	</p>
{/if}
{#key document.versionId}
	<DocumentSigning
		documentId={document.id}
		versionId={document.versionId}
		title={document.title}
		content={document.content}
		{facts}
		{placeholders}
		kept={document.kept}
		{recorded}
		{onOpenLink}
	/>
{/key}
