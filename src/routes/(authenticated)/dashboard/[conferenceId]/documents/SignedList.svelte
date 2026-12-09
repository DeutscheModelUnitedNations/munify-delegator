<!--
	@component
	Everything the person signed, with the version and the day, and one PDF of it all to download
	(`signedDocumentsPdfPath`, in the page's language, which names the file) once every signature
	made in the app has its own.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { getLocale, localizeHref } from '#lib/paraglide/runtime';
	import { signedDocumentsPdfPath } from '#lib/documents/signedDocumentsDownload';
	import type { DocumentToSign } from './documentsToSign';

	interface Props {
		documents: readonly DocumentToSign[];
		/** Where the PDF is downloaded; without it (the team's preview) the button only shows. */
		conferenceId?: string;
	}

	let { documents, conferenceId }: Props = $props();

	const signatures = $derived(documents.flatMap((document) => document.signed ?? []));
	/** A signature made in the app still waits for its PDF: the merged one would lack it. */
	const pending = $derived(
		signatures.some((signature) => signature.via !== 'PAPER' && !signature.pdfFile)
	);
	const anyPdf = $derived(signatures.some((signature) => !!signature.pdfFile));

	const onDate = (date: Date | undefined) =>
		date ? new Date(date).toLocaleDateString(getLocale()) : '';
</script>

<section class="border-base-300 rounded-box flex flex-col border" data-testid="signed-list">
	<header class="flex flex-wrap items-center justify-between gap-3 p-4">
		<h3 class="flex items-center gap-2 font-bold">
			<i aria-hidden="true" class="ph-duotone ph-files text-xl"></i>
			{m.documentsSignedListTitle()}
		</h3>
		{#if pending}
			<p role="status" class="text-base-content/70 flex items-center gap-2 text-sm">
				<span class="loading loading-spinner loading-sm" aria-hidden="true"></span>
				{m.documentsSignedPdfPending()}
			</p>
		{:else if anyPdf || !conferenceId}
			<a
				class={['btn btn-primary btn-sm', !conferenceId && 'btn-disabled']}
				href={conferenceId ? localizeHref(signedDocumentsPdfPath(conferenceId)) : undefined}
				download
				data-testid="signed-documents-pdf"
			>
				<i aria-hidden="true" class="ph-duotone ph-file-pdf"></i>
				{m.documentsSignedPdfDownload()}
			</a>
		{/if}
	</header>
	<ul class="divide-base-300 border-base-300 divide-y border-t">
		{#each documents as document (document.id)}
			<li class="flex items-center gap-3 px-4 py-3">
				<i aria-hidden="true" class="ph-fill ph-check-circle text-success text-lg"></i>
				<span class="flex flex-col">
					<span class="font-medium">{document.title}</span>
					<span class="text-base-content/70 text-sm">
						{m.documentVersionNumber({ number: document.number })} · {m.documentSignedOn({
							date: onDate(document.signed?.signedAt)
						})}
					</span>
				</span>
			</li>
		{/each}
	</ul>
</section>
