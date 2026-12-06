<!--
	@component
	What stays under a done step of the documents flow: the postal address while the guardians'
	document is still to be sent, or a signed document opened again (`SignedDocumentView`, with its
	own loading and failure, so opening it never holds up the flow).
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import type { DocumentFacts } from '#lib/documents/conditions';
	import type { DocumentPlaceholderValues } from '#lib/documents/fingerprint';
	import AddressBox from './AddressBox.svelte';
	import SignedDocumentView from './SignedDocumentView.svelte';

	interface Props {
		conferenceId: string;
		userId: string;
		/** Show the postal address. */
		address: boolean;
		/** The signed document to show again, if one is opened. */
		documentId: string | undefined;
		facts: DocumentFacts | undefined;
		placeholders: DocumentPlaceholderValues;
	}

	let { conferenceId, userId, address, documentId, facts, placeholders }: Props = $props();
</script>

{#if address}
	<div class="mt-4"><AddressBox {conferenceId} /></div>
{:else if documentId && facts}
	<svelte:boundary>
		<SignedDocumentView {conferenceId} {userId} {documentId} {facts} {placeholders} />
		{#snippet pending()}
			<span class="loading loading-dots loading-sm mt-4" aria-hidden="true"></span>
		{/snippet}
		{#snippet failed()}
			<p role="alert" class="text-error mt-4 text-sm">{m.genericError()}</p>
		{/snippet}
	</svelte:boundary>
{/if}
