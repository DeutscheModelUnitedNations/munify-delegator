<!--
	@component
	The line under a document's title in the user card: when and how it was signed, or when and why
	the signature was taken back, or that it is not signed yet; and its PDF where there is one.
-->
<script lang="ts">
	import PdfLink from '#lib/components/documents/PdfLink.svelte';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import type { DocumentStatus } from '#lib/documents/status';
	import { invalidationLabel } from './documentRowOptions';

	interface Props {
		status: DocumentStatus;
		signature:
			| {
					via: string;
					signedAt: Date;
					pdfFile?: { url: string; fileName?: string | null } | null;
			  }
			| undefined;
		takenBack: { invalidatedAt: Date; invalidatedReason?: string | null } | undefined;
	}

	let { status, signature, takenBack }: Props = $props();

	const day = (date: Date) => new Date(date).toLocaleDateString(getLocale());
	const reason = $derived(invalidationLabel(takenBack?.invalidatedReason));
	const pdf = $derived(signature?.pdfFile);
</script>

<div class="text-base-content/70 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
	{#if signature}
		<span>
			{m.documentSignedOn({ date: day(signature.signedAt) })}
			{#if signature.via === 'PAPER'}· {m.documentViaPaper()}{/if}
		</span>
	{:else if status === 'RESIGN' && takenBack}
		<span>
			{m.documentInvalidatedOn({ date: day(takenBack.invalidatedAt) })}
			{#if reason}· {reason}{/if}
		</span>
	{:else}
		<span>{m.documentNotSignedYet()}</span>
	{/if}
	{#if pdf}
		<!-- Above the head's stretched button, so it downloads rather than opens the answers -->
		<PdfLink file={pdf} class="link link-hover relative inline-flex items-center gap-1" />
	{/if}
</div>
