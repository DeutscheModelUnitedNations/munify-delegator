<!--
	@component
	One document to sign: its text and the fields that show, then all answers at
	a glance, then signing with the full name and a drawn signature. Answers are kept as the person
	goes (`saveDocumentProgress`), so they can leave and come back.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { logger } from '#lib/logger';
	import { markErrorShown } from '#lib/utils/toast';
	import type { AnswerValue, Answers, DocumentFacts } from '#lib/documents/conditions';
	import {
		answerIssues,
		visibleDocument,
		withAnswer,
		type AnswerIssue
	} from '#lib/documents/answers';
	import type { DocumentPlaceholderValues } from '#lib/documents/fingerprint';
	import type { DocumentContent } from '#lib/documents/schema';
	import DocumentView from '#lib/components/documents/DocumentView.svelte';
	import AnswerReview from './AnswerReview.svelte';
	import SignatureForm from './SignatureForm.svelte';

	interface Props {
		documentId: string;
		versionId: string;
		title: string;
		content: DocumentContent;
		facts: DocumentFacts;
		placeholders: DocumentPlaceholderValues;
		/** Kept answers of this version. */
		kept: { answers: Answers } | undefined;
		/** False while impersonating: nothing is kept or signed. */
		recorded: boolean;
		onOpenLink: (documentId: string) => void;
	}

	let {
		documentId,
		versionId,
		title,
		content,
		facts,
		placeholders,
		kept,
		recorded,
		onOpenLink
	}: Props = $props();

	let answers = $state<Answers>(untrack(() => kept?.answers ?? {}));
	let step = $state<'text' | 'review' | 'sign'>('text');
	let issues = $state<AnswerIssue[]>([]);
	let heading: HTMLElement | undefined = $state();

	const visible = $derived(visibleDocument({ content, facts, answers }));
	const STEPS = ['text', 'review', 'sign'] as const;
	const at = $derived(STEPS.indexOf(step));

	function answer({ fieldId, value }: { fieldId: string; value: AnswerValue | undefined }) {
		answers = withAnswer({ content, facts, answers, fieldId, value });
		if (issues.length > 0) issues = issues.filter((issue) => issue.fieldId !== fieldId);
	}

	async function keep() {
		if (!recorded) return;
		try {
			await client.mutate.saveDocumentProgress({
				__args: { documentId, versionId, answers },
				updatedAt: true
			});
		} catch (error) {
			// keeping is a convenience: the answers are still on screen and go with the signature
			markErrorShown(error);
			logger.warn('Keeping the answers to a document failed', error);
		}
	}

	function goTo(next: typeof step) {
		step = next;
		void keep();
		heading?.focus();
		heading?.scrollIntoView({ block: 'nearest' });
	}

	/** To the review once every field that shows is answered as it must be. */
	function next() {
		issues = answerIssues({ content, facts, answers });
		if (issues.length === 0) goTo('review');
	}
</script>

<div class="flex flex-col gap-4" data-testid="document-signing">
	<ol class="steps steps-horizontal w-full text-xs" aria-label={m.documentSigningProgress()}>
		<li class="step step-primary">{m.documentStepText()}</li>
		<li class={['step', at >= 1 && 'step-primary']}>{m.documentReview()}</li>
		<li class={['step', at >= 2 && 'step-primary']}>{m.documentSign()}</li>
	</ol>

	<h3 class="text-lg font-semibold" tabindex="-1" bind:this={heading}>
		{#if step === 'text'}
			{title}
		{:else if step === 'review'}
			{m.documentReviewTitle()}
		{:else}
			{m.documentSignTitle()}
		{/if}
	</h3>

	{#if step === 'text'}
		<DocumentView
			{content}
			{facts}
			{answers}
			{placeholders}
			{issues}
			disabled={!recorded}
			onAnswer={answer}
			{onOpenLink}
		/>
		{#if issues.length > 0}
			<p role="alert" class="alert alert-warning alert-soft">
				{m.documentIncomplete({ count: issues.length })}
			</p>
		{/if}
		<div class="flex justify-end gap-2">
			<button type="button" class="btn btn-primary" onclick={next}>
				{m.next()}
				<i aria-hidden="true" class="ph-bold ph-arrow-right"></i>
			</button>
		</div>
	{:else if step === 'review'}
		<AnswerReview fields={visible.fields} answers={visible.answers} onEdit={() => goTo('text')} />
		<div class="flex justify-between gap-2">
			<button type="button" class="btn btn-ghost" onclick={() => goTo('text')}>
				<i aria-hidden="true" class="ph-bold ph-arrow-left"></i>
				{m.back()}
			</button>
			<button type="button" class="btn btn-primary" onclick={() => goTo('sign')}>
				{m.documentToSigning()}
				<i aria-hidden="true" class="ph-bold ph-arrow-right"></i>
			</button>
		</div>
	{:else}
		<SignatureForm
			{documentId}
			{versionId}
			{title}
			answers={visible.answers}
			printedName={placeholders.Name}
			{recorded}
		>
			{#snippet back()}
				<button type="button" class="btn btn-ghost" onclick={() => goTo('review')}>
					<i aria-hidden="true" class="ph-bold ph-arrow-left"></i>
					{m.back()}
				</button>
			{/snippet}
		</SignatureForm>
	{/if}
</div>
