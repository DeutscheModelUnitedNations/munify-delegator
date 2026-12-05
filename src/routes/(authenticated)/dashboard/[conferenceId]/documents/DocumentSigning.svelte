<!--
	@component
	One document to sign, a section at a time: its text and the fields that show, then all answers at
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
		/** Kept answers of this version, and the section the person was at. */
		kept: { answers: Answers; sectionIndex: number } | undefined;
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
	let position = $state(untrack(() => kept?.sectionIndex ?? 0));
	let issues = $state<AnswerIssue[]>([]);
	let heading: HTMLElement | undefined = $state();

	const visible = $derived(visibleDocument({ content, facts, answers }));
	const sections = $derived(visible.sections);
	const reviewAt = $derived(sections.length);
	const signAt = $derived(sections.length + 1);
	const at = $derived(Math.min(position, signAt));
	const section = $derived(at < reviewAt ? sections[at] : undefined);

	function answer({ fieldId, value }: { fieldId: string; value: AnswerValue | undefined }) {
		answers = withAnswer({ content, facts, answers, fieldId, value });
		if (issues.length > 0) issues = issues.filter((issue) => issue.fieldId !== fieldId);
	}

	async function keep(sectionIndex: number) {
		if (!recorded) return;
		try {
			await client.mutate.saveDocumentProgress({
				__args: { documentId, versionId, answers, sectionIndex },
				sectionIndex: true
			});
		} catch (error) {
			// keeping is a convenience: the answers are still on screen and go with the signature
			markErrorShown(error);
			logger.warn('Keeping the answers to a document failed', error);
		}
	}

	function goTo(next: number) {
		position = next;
		void keep(next);
		heading?.focus();
		heading?.scrollIntoView({ block: 'nearest' });
	}

	function next() {
		const own = new Set(section?.fields.map((field) => field.fieldId));
		const found = answerIssues({ content, facts, answers }).filter((issue) =>
			own.has(issue.fieldId)
		);
		issues = found;
		if (found.length === 0) goTo(at + 1);
	}

	function review() {
		const found = answerIssues({ content, facts, answers });
		const firstSection = sections.findIndex((candidate) =>
			candidate.fields.some((field) => found.some((issue) => issue.fieldId === field.fieldId))
		);
		issues = found;
		if (firstSection >= 0) goTo(firstSection);
		else goTo(signAt);
	}
</script>

<div class="flex flex-col gap-4" data-testid="document-signing">
	<ol class="steps steps-horizontal w-full text-xs" aria-label={m.documentSigningProgress()}>
		{#each sections as candidate, index (candidate.sectionId)}
			<li class={['step', index <= at && 'step-primary']}>
				<span class="sr-only">{candidate.title || title}</span>
			</li>
		{/each}
		<li class={['step', at >= reviewAt && 'step-primary']}>{m.documentReview()}</li>
		<li class={['step', at >= signAt && 'step-primary']}>{m.documentSign()}</li>
	</ol>

	<h3 class="text-lg font-semibold" tabindex="-1" bind:this={heading}>
		{#if section}
			{section.title || title}
		{:else if at === reviewAt}
			{m.documentReviewTitle()}
		{:else}
			{m.documentSignTitle()}
		{/if}
	</h3>

	{#if section}
		<DocumentView
			{content}
			sectionId={section.sectionId}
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
				{m.documentSectionIncomplete({ count: issues.length })}
			</p>
		{/if}
		<div class="flex justify-between gap-2">
			<button type="button" class="btn btn-ghost" disabled={at === 0} onclick={() => goTo(at - 1)}>
				<i aria-hidden="true" class="ph-bold ph-arrow-left"></i>
				{m.back()}
			</button>
			<button type="button" class="btn btn-primary" onclick={next}>
				{m.next()}
				<i aria-hidden="true" class="ph-bold ph-arrow-right"></i>
			</button>
		</div>
	{:else if at === reviewAt}
		<AnswerReview {sections} {title} answers={visible.answers} onEdit={goTo} />
		<div class="flex justify-between gap-2">
			<button type="button" class="btn btn-ghost" onclick={() => goTo(Math.max(0, reviewAt - 1))}>
				<i aria-hidden="true" class="ph-bold ph-arrow-left"></i>
				{m.back()}
			</button>
			<button type="button" class="btn btn-primary" onclick={review}>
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
				<button type="button" class="btn btn-ghost" onclick={() => goTo(reviewAt)}>
					<i aria-hidden="true" class="ph-bold ph-arrow-left"></i>
					{m.back()}
				</button>
			{/snippet}
		</SignatureForm>
	{/if}
</div>
