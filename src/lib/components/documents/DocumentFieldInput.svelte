<!--
	@component
	One field of a document as the person filling it in sees it: a checkbox, a choice, a text, a
	number or a date, labelled, with its help and the problem with the current answer.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import type { AnswerValue } from '#lib/documents/conditions';
	import type { DocumentField } from '#lib/documents/schema';
	import { answerFromInput, inputAttrsOf, inputValueOf } from './fieldInput';
	import FieldLabel from './FieldLabel.svelte';
	import ChoiceInput from './ChoiceInput.svelte';

	interface Props {
		field: DocumentField;
		value: AnswerValue | undefined;
		/** What is wrong with the answer, shown once the person tried to go on. */
		issue?: 'required' | 'invalid';
		disabled?: boolean;
		onChange: (value: AnswerValue | undefined) => void;
	}

	let { field, value, issue, disabled = false, onChange }: Props = $props();

	const id = $derived(`document-field-${field.fieldId}`);
	const helpId = $derived(`${id}-help`);
	const issueId = $derived(`${id}-issue`);
	const describedBy = $derived(
		[field.help ? helpId : undefined, issue ? issueId : undefined].filter(Boolean).join(' ') ||
			undefined
	);
	const common = $derived({
		id,
		disabled,
		'aria-describedby': describedBy,
		'aria-invalid': issue ? ('true' as const) : undefined
	});
	const input = (raw: string) => onChange(answerFromInput({ field, raw }));
</script>

<div class="flex flex-col gap-1" data-testid="document-field">
	{#if field.fieldType === 'checkbox'}
		<label class="flex cursor-pointer items-start gap-3">
			<input
				{...common}
				type="checkbox"
				class={['checkbox mt-0.5', issue && 'checkbox-error']}
				checked={value === true}
				onchange={(event) => onChange(event.currentTarget.checked)}
			/>
			<span class="whitespace-pre-line"
				><FieldLabel label={field.label} required={field.required} /></span
			>
		</label>
	{:else if field.fieldType === 'choice'}
		<ChoiceInput {field} name={id} {value} {disabled} {describedBy} {onChange} />
	{:else}
		<label class="fieldset-legend whitespace-pre-line" for={id}
			><FieldLabel label={field.label} required={field.required} /></label
		>
		{#if field.fieldType === 'text' && field.multiline}
			<textarea
				{...common}
				class={['textarea w-full', issue && 'textarea-error']}
				maxlength={field.maxLength}
				rows="4"
				value={inputValueOf({ field, value })}
				oninput={(event) => input(event.currentTarget.value)}></textarea>
		{:else}
			<input
				{...common}
				{...inputAttrsOf(field)}
				class={['input w-full', issue && 'input-error']}
				value={inputValueOf({ field, value })}
				oninput={(event) => input(event.currentTarget.value)}
			/>
		{/if}
	{/if}
	{#if field.help}
		<p id={helpId} class="text-sm whitespace-pre-line opacity-70">{field.help}</p>
	{/if}
	{#if issue}
		<p id={issueId} class="text-error text-sm">
			{issue === 'required' ? m.documentAnswerRequired() : m.documentAnswerInvalid()}
		</p>
	{/if}
</div>
