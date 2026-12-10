<!--
	@component
	A document's second step in the flow: signing with the full name and a drawn signature, only
	once every field that shows is answered as it must be (`answerIssues`). "Back" opens the
	document's first step again.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import type { Answers, DocumentFacts } from '#lib/documents/conditions';
	import { answerIssues, visibleDocument } from '#lib/documents/answers';
	import type { DocumentPlaceholderValues } from '#lib/documents/fingerprint';
	import SignatureForm from './SignatureForm.svelte';
	import type { DocumentToSign } from './documentsToSign';

	interface Props {
		document: DocumentToSign;
		facts: DocumentFacts;
		placeholders: DocumentPlaceholderValues;
		/** The label of the sign button (`signButtonLabelOf`). */
		signLabel: string;
		answers: Answers;
		/** Back to the text, to change answers. */
		onEdit: () => void;
		/** False while impersonating: nothing is signed. */
		recorded: boolean;
	}

	let { document, facts, placeholders, signLabel, answers, onEdit, recorded }: Props = $props();

	const visible = $derived(visibleDocument({ content: document.content, facts, answers }));
	const openAnswers = $derived(answerIssues({ content: document.content, facts, answers }).length);
</script>

<div class="flex flex-col gap-4" data-testid="document-sign">
	<SignatureForm
		documentId={document.id}
		versionId={document.versionId}
		title={document.title}
		answers={visible.answers}
		printedName={placeholders.Name}
		{openAnswers}
		{recorded}
		{signLabel}
	>
		{#snippet back()}
			<button type="button" class="btn btn-ghost" onclick={onEdit}>
				<i aria-hidden="true" class="ph-bold ph-arrow-left"></i>
				{m.back()}
			</button>
		{/snippet}
	</SignatureForm>
</div>
