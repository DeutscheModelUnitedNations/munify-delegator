<!--
	@component
	A document's step in the documents flow: reading and filling it in (`FillStep`), or, once filled
	in, the answers at a glance and the signature (`SignOffStep`).
-->
<script lang="ts">
	import type { Answers, DocumentFacts } from '#lib/documents/conditions';
	import type { DocumentPlaceholderValues } from '#lib/documents/fingerprint';
	import FillStep from './FillStep.svelte';
	import SignOffStep from './SignOffStep.svelte';
	import type { DocumentToSign } from './documentsToSign';

	interface Props {
		/** The document whose text is filled in here, or the one signed here. */
		fill: DocumentToSign | undefined;
		sign: DocumentToSign | undefined;
		facts: DocumentFacts;
		placeholders: DocumentPlaceholderValues;
		/** The label of the sign button (`signButtonLabelOf`). */
		signLabel: string;
		answersOf: (document: DocumentToSign) => Answers;
		onAnswers: (change: { document: DocumentToSign; answers: Answers }) => void;
		onFilled: (document: DocumentToSign) => void;
		/** Back to a document's text, to change answers. */
		onEdit: (document: DocumentToSign) => void;
		/** False while impersonating: nothing is kept or signed. */
		recorded: boolean;
		onOpenLink: (documentId: string) => void;
	}

	let {
		fill,
		sign,
		facts,
		placeholders,
		signLabel,
		answersOf,
		onAnswers,
		onFilled,
		onEdit,
		recorded,
		onOpenLink
	}: Props = $props();
</script>

{#if fill}
	{#key fill.versionId}
		<FillStep
			document={fill}
			{facts}
			{placeholders}
			answers={answersOf(fill)}
			onAnswers={(answers) => onAnswers({ document: fill, answers })}
			onFilled={() => onFilled(fill)}
			{recorded}
			{onOpenLink}
		/>
	{/key}
{:else if sign}
	<SignOffStep
		document={sign}
		{facts}
		{placeholders}
		{signLabel}
		answers={answersOf(sign)}
		onEdit={() => onEdit(sign)}
		{recorded}
	/>
{/if}
