<!--
	@component
	Everything the person signed, with the version, the day and the PDF once it is made.
-->
<script lang="ts">
	import PdfLink from '#lib/components/documents/PdfLink.svelte';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import type { DocumentToSign } from './documentsToSign';

	let { documents }: { documents: readonly DocumentToSign[] } = $props();

	const onDate = (date: Date | undefined) =>
		date ? new Date(date).toLocaleDateString(getLocale()) : '';
</script>

<ul class="flex flex-col gap-2">
	{#each documents as document (document.id)}
		{@const pdf = document.signed?.pdfFile}
		<li class="bg-base-200 rounded-box flex flex-wrap items-center justify-between gap-2 p-3">
			<span>
				<span class="font-medium">{document.title}</span>
				<span class="text-base-content/70 text-sm">
					· {m.documentVersionNumber({ number: document.number })} · {m.documentSignedOn({
						date: onDate(document.signed?.signedAt)
					})}
				</span>
			</span>
			{#if pdf}
				<PdfLink file={pdf} class="btn btn-sm" />
			{:else}
				<span class="text-base-content/70 text-sm">{m.documentPdfPending()}</span>
			{/if}
		</li>
	{/each}
</ul>
