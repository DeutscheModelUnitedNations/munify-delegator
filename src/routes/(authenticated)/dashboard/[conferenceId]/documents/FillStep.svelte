<!--
	@component
	A document's first step in the flow: why it is to be signed again, if it is, its text and the
	fields that show. "Next" stays disabled until every field that shows is answered as it must be
	(the count of what is open beside it); it keeps the answers (`saveDocumentProgress`) so the person
	can leave and come back, and opens the signing step.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { logger } from '#lib/logger';
	import { markErrorShown } from '#lib/utils/toast';
	import type { AnswerValue, Answers, DocumentFacts } from '#lib/documents/conditions';
	import { answerIssues, withAnswer } from '#lib/documents/answers';
	import { createTouchedIssues } from '#lib/components/documents/touchedIssues.svelte.js';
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

	const openId = $props.id();

	const issues = $derived(answerIssues({ content: document.content, facts, answers }));
	/** Only the issues of fields answered in this visit are marked in the document. */
	const touched = createTouchedIssues(() => issues);

	function answer({ fieldId, value }: { fieldId: string; value: AnswerValue | undefined }) {
		onAnswers(withAnswer({ content: document.content, facts, answers, fieldId, value }));
		touched.touch(fieldId);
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
		issues={touched.shown}
		disabled={!recorded}
		onAnswer={answer}
		{onOpenLink}
	/>
	<div class="flex flex-wrap items-center justify-end gap-3">
		{#if issues.length > 0}
			<p id={openId} role="status" class="text-base-content/70 text-sm">
				{m.documentPreviewIssues({ count: issues.length })}
			</p>
		{/if}
		<button
			type="button"
			class="btn btn-primary"
			disabled={issues.length > 0}
			aria-describedby={issues.length > 0 ? openId : undefined}
			onclick={next}
		>
			{m.next()}
			<i aria-hidden="true" class="ph-bold ph-arrow-right"></i>
		</button>
	</div>
</div>
