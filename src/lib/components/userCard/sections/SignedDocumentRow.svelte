<!--
	@component
	One application document in the user card: its title and status, which participant care marks
	(problem, to check) and where it takes the signature back or records one on paper; how and when
	it was signed or why it was taken back; its PDF and its answers; and for a minor the guardians'
	lines on the guardian sheet.
-->
<script lang="ts">
	import SignedDocumentLine from './SignedDocumentLine.svelte';
	import LoadBoundary from '#lib/components/LoadBoundary.svelte';
	import SignatureAnswers from './SignatureAnswers.svelte';
	import GuardianReadingRow from './GuardianReadingRow.svelte';
	import StateMenu from '../ui/StateMenu.svelte';
	import ToneIcon from '../ui/ToneIcon.svelte';
	import { m } from '#lib/paraglide/messages';
	import { documentStatusLabel } from '#lib/components/documents/labels';
	import type { DocumentReview, DocumentStatus } from '#lib/documents/status';
	import {
		DOCUMENT_STATUS_LOOK,
		documentMarkOptions,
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
		/** Answers are saved for it without a signature (the paper registration's record) */
		saved: boolean;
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
		saved,
		takenBack,
		review,
		guardians,
		canSettle,
		busy,
		onReview,
		onInvalidate,
		onRecordPaper
	}: Props = $props();

	const look = $derived(DOCUMENT_STATUS_LOOK[status]);
	/** A record asking nobody is only read, never marked */
	const settles = $derived(canSettle && status !== 'NOT_REQUIRED');

	let answersOpen = $state(false);
	const answersId = $props.id();
	/** A signature's answers, or those saved without one */
	const answersOf = $derived(
		signature ? { signatureId: signature.id } : saved ? { documentId } : undefined
	);
	const answersShown = $derived(answersOf !== undefined && answersOpen);
</script>

<li class="flex flex-col gap-2 py-3">
	<!-- The head opens the answers where there are some: a button stretched behind it, the menu and
	the PDF link above it -->
	<div class="relative flex items-start gap-x-3">
		{#if answersOf}
			<button
				type="button"
				class="rounded-box hover:bg-base-content/5 focus-visible:outline-primary absolute -inset-x-2 -inset-y-1.5 cursor-pointer transition-colors focus-visible:outline-2"
				aria-expanded={answersOpen}
				aria-controls={answersId}
				aria-label="{m.documentAnswersShow()}: {title}"
				onclick={() => (answersOpen = !answersOpen)}
			></button>
		{/if}
		<span class="flex h-8 items-center"><ToneIcon icon="file-text" /></span>
		<div class="flex min-w-0 flex-1 flex-col gap-1">
			<div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
				<span class="flex min-h-8 items-center gap-2 font-medium">
					{title}
					{#if answersOf}
						<i
							aria-hidden="true"
							class={[
								'ph ph-caret-down text-base-content/50 text-xs transition-transform',
								answersOpen && 'rotate-180'
							]}
						></i>
					{/if}
				</span>
				{#if settles}
					<span class="relative">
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
					</span>
				{:else}
					<span class="flex items-center gap-1.5 text-sm">
						<ToneIcon icon={look.icon} tone={look.tone} small />
						{documentStatusLabel[status]()}
					</span>
				{/if}
			</div>

			<SignedDocumentLine {status} {signature} {takenBack} />
		</div>
	</div>

	{#if answersShown || guardians}
		<div class="flex flex-col gap-2 sm:pl-9">
			{#if answersOf && answersOpen}
				<div id={answersId} class="bg-base-200/50 rounded-box px-4 py-3">
					<LoadBoundary pendingClass="p-2">
						<SignatureAnswers {participantId} of={answersOf} />
					</LoadBoundary>
				</div>
			{/if}

			{#if guardians}
				<!-- One line per guardian, their columns aligned across the lines where there is room -->
				<div
					class="bg-base-200/50 rounded-box flex flex-col gap-2 px-3 py-2 sm:grid sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:gap-x-6"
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
	{/if}
</li>
