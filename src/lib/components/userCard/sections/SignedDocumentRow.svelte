<!--
	@component
	One application document in the user card: its title and status, which participant care marks
	(problem, to check) and where it takes the signature back or records one on paper; how and when
	it was signed or why it was taken back; its PDF and its answers; and for a minor the guardians'
	lines on the guardian sheet.
-->
<script lang="ts">
	import PdfLink from '#lib/components/documents/PdfLink.svelte';
	import LoadBoundary from '#lib/components/LoadBoundary.svelte';
	import SignatureAnswers from './SignatureAnswers.svelte';
	import GuardianReadingRow from './GuardianReadingRow.svelte';
	import StateMenu from '../ui/StateMenu.svelte';
	import ToneIcon from '../ui/ToneIcon.svelte';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { documentStatusLabel } from '#lib/components/documents/labels';
	import type { DocumentReview, DocumentStatus } from '#lib/documents/status';
	import {
		DOCUMENT_STATUS_LOOK,
		documentMarkOptions,
		invalidationLabel,
		markOf,
		reviewOfMark
	} from './documentRowOptions';

	interface Props {
		participantId: string;
		documentId: string;
		title: string;
		status: DocumentStatus;
		signature:
			| {
					id: string;
					via: string;
					signedAt: Date;
					pdfFile?: { url: string; fileName?: string | null } | null;
			  }
			| undefined;
		/** The signature taken back last, said while the person has to sign again */
		takenBack: { invalidatedAt: Date; invalidatedReason?: string | null } | undefined;
		review: string | null | undefined;
		/** The current guardian sheet, where it covers this document */
		guardians:
			| {
					sheetId: string;
					names: string[];
					readings: {
						guardianIndex: number;
						signed: string;
						placeDate: string;
						source: string;
					}[];
			  }
			| undefined;
		/** Whether the caller is participant care, who marks, takes back and records. */
		canSettle: boolean;
		busy: boolean;
		onReview: (review: DocumentReview | null) => void;
		onInvalidate: () => void;
		onRecordPaper: () => void;
	}

	let {
		participantId,
		documentId,
		title,
		status,
		signature,
		takenBack,
		review,
		guardians,
		canSettle,
		busy,
		onReview,
		onInvalidate,
		onRecordPaper
	}: Props = $props();

	const pdf = $derived(signature?.pdfFile);
	const look = $derived(DOCUMENT_STATUS_LOOK[status]);
	/** A record asking nobody is only read, never marked */
	const settles = $derived(canSettle && status !== 'NOT_REQUIRED');
	const day = (date: Date) => new Date(date).toLocaleDateString(getLocale());
	const reason = $derived(invalidationLabel(takenBack?.invalidatedReason));

	let answersOpen = $state(false);
	const answersId = $props.id();
</script>

<li class="flex items-start gap-x-3 py-3">
	<span class="flex h-8 items-center"><ToneIcon icon="file-text" /></span>
	<div class="flex min-w-0 flex-1 flex-col gap-1.5">
		<div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
			<span class="font-medium">{title}</span>
			{#if settles}
				<StateMenu
					name={title}
					active={markOf(review)}
					options={documentMarkOptions({ status, review })}
					disabled={busy}
					onSelect={(mark) => onReview(reviewOfMark(mark))}
					action={signature
						? {
								label: m.documentInvalidate(),
								icon: 'arrow-counter-clockwise',
								tone: 'warning',
								onSelect: onInvalidate
							}
						: { label: m.documentRecordPaper(), icon: 'pen-nib', onSelect: onRecordPaper }}
				/>
			{:else}
				<span class="flex items-center gap-1.5 text-sm">
					<ToneIcon icon={look.icon} tone={look.tone} small />
					{documentStatusLabel[status]()}
				</span>
			{/if}
		</div>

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
				<PdfLink file={pdf} class="link link-hover inline-flex items-center gap-1" />
			{/if}
			{#if signature}
				<button
					type="button"
					class="link link-hover inline-flex items-center gap-1"
					aria-expanded={answersOpen}
					aria-controls={answersId}
					onclick={() => (answersOpen = !answersOpen)}
				>
					<i
						aria-hidden="true"
						class={['ph ph-caret-right transition-transform', answersOpen && 'rotate-90']}
					></i>
					{m.documentAnswersShow()}
				</button>
			{/if}
		</div>

		{#if signature && answersOpen}
			<div id={answersId} class="bg-base-200/50 rounded-box p-3">
				<LoadBoundary pendingClass="p-2">
					<SignatureAnswers {participantId} signatureId={signature.id} />
				</LoadBoundary>
			</div>
		{/if}

		{#if guardians}
			<!-- One line per guardian, their columns aligned across the lines where there is room -->
			<div
				class="bg-base-200/50 rounded-box mt-1 flex flex-col gap-2 px-3 py-2 sm:grid sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:gap-x-6"
			>
				{#each guardians.names as name, guardianIndex (guardianIndex)}
					<GuardianReadingRow
						sheetId={guardians.sheetId}
						{documentId}
						documentTitle={title}
						{name}
						{guardianIndex}
						reading={guardians.readings.find(
							(candidate) => candidate.guardianIndex === guardianIndex
						)}
						{canSettle}
					/>
				{/each}
			</div>
		{/if}
	</div>
</li>
