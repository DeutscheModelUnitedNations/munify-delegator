<!--
	@component
	A document's first step in the flow: why it is to be signed again, if it is, its text and the
	fields that show. "Next" checks the answers, keeps them (`saveDocumentProgress`) so the person
	can leave and come back, and opens the signing step.
-->
<script lang="ts">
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
	import DocumentView from '#lib/components/documents/DocumentView.svelte';
	import type { DocumentToSign } from './documentsToSign';

	interface Props {
		document: DocumentToSign;
		facts: DocumentFacts;
		placeholders: DocumentPlaceholderValues;
		answers: Answers;
		onAnswers: (answers: Answers) => void;
		/** Every field that shows is answered as it must be. */
		onFilled: () => void;
		/** False while impersonating: nothing is kept. */
		recorded: boolean;
		onOpenLink: (documentId: string) => void;
	}

	let { document, facts, placeholders, answers, onAnswers, onFilled, recorded, onOpenLink }: Props =
		$props();

	let issues = $state<AnswerIssue[]>([]);
	const titleId = $props.id();

	/** What a minor's guardians confirm of this document on their sheet, as it shows now. */
	const forGuardians = $derived(
		facts.minor
			? visibleDocument({ content: document.content, facts, answers }).fields.filter(
					(field) => field.guardianConsent
				)
			: []
	);

	function answer({ fieldId, value }: { fieldId: string; value: AnswerValue | undefined }) {
		onAnswers(withAnswer({ content: document.content, facts, answers, fieldId, value }));
		if (issues.length > 0) issues = issues.filter((issue) => issue.fieldId !== fieldId);
	}

	async function keep() {
		if (!recorded) return;
		try {
			await client.mutate.saveDocumentProgress({
				__args: { documentId: document.id, versionId: document.versionId, answers },
				updatedAt: true
			});
		} catch (error) {
			// keeping is a convenience: the answers are still on screen and go with the signature
			markErrorShown(error);
			logger.warn('Keeping the answers to a document failed', error);
		}
	}

	function next() {
		issues = answerIssues({ content: document.content, facts, answers });
		if (issues.length > 0) return;
		void keep();
		onFilled();
	}
</script>

<div class="flex flex-col gap-4" data-testid="document-fill">
	{#if document.invalidated}
		<p role="status" class="alert alert-warning alert-soft">
			<i aria-hidden="true" class="ph-duotone ph-arrows-clockwise text-xl"></i>
			{document.invalidated.invalidatedReason === 'DETAILS_CHANGED'
				? m.documentResignDetails()
				: m.documentResignVersion()}
		</p>
	{/if}
	<DocumentView
		content={document.content}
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
	{#if forGuardians.length > 0}
		<section
			class="border-secondary bg-secondary/5 rounded-e-box flex items-start gap-3 border-s-4 p-4"
			aria-labelledby={titleId}
			data-testid="guardian-fields"
		>
			<i aria-hidden="true" class="ph-duotone ph-hand-heart text-secondary mt-0.5 text-xl"></i>
			<div class="flex flex-col gap-1">
				<h3 id={titleId} class="font-semibold">{m.documentGuardianFieldsTitle()}</h3>
				<p class="text-sm">{m.documentGuardianFieldsIntro()}</p>
				<ul class="list-disc ps-5 text-sm">
					{#each forGuardians as field (field.fieldId)}
						<li>{field.label}</li>
					{/each}
				</ul>
			</div>
		</section>
	{/if}
	<div class="flex justify-end">
		<button type="button" class="btn btn-primary" onclick={next}>
			{m.next()}
			<i aria-hidden="true" class="ph-bold ph-arrow-right"></i>
		</button>
	</div>
</div>
