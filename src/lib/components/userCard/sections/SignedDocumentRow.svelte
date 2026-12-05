<!--
	@component
	One application document in the user card: its title, when and how it was signed, its status,
	the PDF, and for participant care the review mark and taking it back or recording paper.
-->
<script lang="ts">
	import PdfLink from '#lib/components/documents/PdfLink.svelte';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { documentStatusBadge, documentStatusLabel } from '#lib/components/documents/labels';
	import type { DocumentReview, DocumentStatus } from '#lib/documents/status';

	interface Props {
		title: string;
		status: DocumentStatus;
		signature:
			| { via: string; signedAt: Date; pdfFile?: { url: string; fileName?: string | null } | null }
			| undefined;
		review: string | null | undefined;
		/** Whether the caller is participant care, who marks, takes back and records. */
		canSettle: boolean;
		busy: boolean;
		onReview: (review: DocumentReview | null) => void;
		onInvalidate: () => void;
		onRecordPaper: () => void;
	}

	let {
		title,
		status,
		signature,
		review,
		canSettle,
		busy,
		onReview,
		onInvalidate,
		onRecordPaper
	}: Props = $props();

	const REVIEWS: { value: DocumentReview | ''; label: () => string }[] = [
		{ value: '', label: () => m.documentReviewNone() },
		{ value: 'NEEDS_HUMAN_REVIEW', label: () => m.documentStatusInReview() },
		{ value: 'PROBLEM', label: () => m.documentStatusProblem() }
	];
	const asReview = (value: string) =>
		REVIEWS.find((candidate) => candidate.value === value)?.value || null;
	const pdf = $derived(signature?.pdfFile);
</script>

<li class="flex flex-wrap items-center justify-between gap-2">
	<span class="min-w-0">
		<span class="font-medium">{title}</span>
		{#if signature}
			<span class="text-base-content/70 text-sm">
				· {m.documentSignedOn({
					date: new Date(signature.signedAt).toLocaleDateString(getLocale())
				})}
				{#if signature.via === 'PAPER'}({m.documentViaPaper()}){/if}
			</span>
		{/if}
	</span>
	<span class="flex items-center gap-2">
		<span class={['badge badge-sm badge-soft', documentStatusBadge[status]]}>
			{documentStatusLabel[status]()}
		</span>
		{#if canSettle}
			<select
				class="select select-xs w-auto"
				aria-label={`${title} · ${m.documentTeamReview()}`}
				disabled={busy}
				value={review ?? ''}
				onchange={(event) => onReview(asReview(event.currentTarget.value))}
			>
				{#each REVIEWS as option (option.value)}
					<option value={option.value}>{option.label()}</option>
				{/each}
			</select>
			<button
				class="btn btn-ghost btn-xs"
				disabled={busy}
				onclick={signature ? onInvalidate : onRecordPaper}
			>
				<i
					aria-hidden="true"
					class={['ph-duotone', signature ? 'ph-arrow-counter-clockwise' : 'ph-pen-nib']}
				></i>
				{signature ? m.documentInvalidate() : m.documentRecordPaper()}
			</button>
		{/if}
		{#if pdf}
			<PdfLink file={pdf} iconOnly />
		{/if}
	</span>
</li>
