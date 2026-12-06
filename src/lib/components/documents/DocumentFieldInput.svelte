<!--
	@component
	One field of a document as the person filling it in sees it: a checkbox, a choice, a text, a
	number or a date, labelled, with its help and the problem with the current answer.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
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
		/** Shown to the right of the control, in its row (a hint icon). */
		trailing?: Snippet;
	}

	let { field, value, issue, disabled = false, onChange, trailing }: Props = $props();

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
	/** A text field, which may span several lines. */
	const textField = $derived(field.fieldType === 'text' ? field : undefined);
	/** A control's daisyUI class, with its error look while the answer has an issue. */
	const control = (base: string) => [base, issue && `${base}-error`];
	const issueText = $derived(
		issue === 'required' ? m.documentAnswerRequired() : m.documentAnswerInvalid()
	);
</script>

<div class="flex flex-col gap-1" data-testid="document-field">
	{#if field.fieldType === 'checkbox'}
		<div class="flex items-start gap-3">
			<label class="flex flex-1 cursor-pointer items-start gap-3">
				<input
					{...common}
					type="checkbox"
					class={[control('checkbox'), 'mt-0.5']}
					checked={value === true}
					onchange={(event) => onChange(event.currentTarget.checked)}
				/>
				<span class="whitespace-pre-line"
					><FieldLabel label={field.label} required={field.required} /></span
				>
			</label>
			{@render trailing?.()}
		</div>
	{:else if field.fieldType === 'choice'}
		<div class="flex items-start gap-3">
			<div class="min-w-0 flex-1">
				<ChoiceInput {field} name={id} {value} {disabled} {describedBy} {onChange} />
			</div>
			{@render trailing?.()}
		</div>
	{:else}
		<label class="fieldset-legend whitespace-pre-line" for={id}
			><FieldLabel label={field.label} required={field.required} /></label
		>
		<div class={['flex gap-3', textField?.multiline ? 'items-start' : 'items-center']}>
			{#if textField?.multiline}
				<textarea
					{...common}
					class={[control('textarea'), 'w-full']}
					maxlength={textField.maxLength}
					rows="4"
					value={inputValueOf({ field, value })}
					oninput={(event) => input(event.currentTarget.value)}></textarea>
			{:else}
				<input
					{...common}
					{...inputAttrsOf(field)}
					class={[control('input'), 'w-full']}
					value={inputValueOf({ field, value })}
					oninput={(event) => input(event.currentTarget.value)}
				/>
			{/if}
			{@render trailing?.()}
		</div>
	{/if}
	{#if field.help}
		<p id={helpId} class="text-sm whitespace-pre-line opacity-70">{field.help}</p>
	{/if}
	{#if issue}
		<p id={issueId} class="text-error text-sm">{issueText}</p>
	{/if}
</div>
