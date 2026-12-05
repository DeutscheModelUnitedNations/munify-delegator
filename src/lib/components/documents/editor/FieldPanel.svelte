<!--
	@component
	The settings of the field selected in the documents editor: label, help, required, its type's
	settings, its meaning (checkboxes and choice options) and when it shows.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import type { FieldMeaning } from '#lib/documents/meanings';
	import type { DocumentField } from '#lib/documents/schema';
	import ConditionBuilder from './ConditionBuilder.svelte';
	import { fieldTypeLabel } from '../labels';
	import MeaningSelect from './MeaningSelect.svelte';
	import ChoiceOptions from './ChoiceOptions.svelte';
	import FieldBounds from './FieldBounds.svelte';

	interface Props {
		field: DocumentField;
		/** The fields before it, which its condition may read. */
		fieldsBefore: readonly DocumentField[];
		onChange: (field: DocumentField) => void;
		onRemove: () => void;
	}

	let { field, fieldsBefore, onChange, onRemove }: Props = $props();

	/** A number input's value; undefined when empty. */
	const numberOf = (value: string) => (value.trim() === '' ? undefined : Number(value));

	function setMeaning(meaning: FieldMeaning | undefined) {
		const { meaning: _old, ...rest } = field;
		onChange(meaning ? { ...rest, meaning } : rest);
	}

	function setHelp(value: string) {
		const { help: _old, ...rest } = field;
		onChange(value.trim() ? { ...rest, help: value } : rest);
	}

	function setCondition(condition: DocumentField['condition']) {
		const { condition: _old, ...rest } = field;
		onChange(condition ? { ...rest, condition } : rest);
	}
</script>

<div class="flex flex-col gap-3" data-tour="team.documents.field">
	<div class="flex items-center justify-between gap-2">
		<h3 class="font-semibold">{fieldTypeLabel[field.fieldType]()}</h3>
		<button type="button" class="btn btn-ghost btn-sm text-error" onclick={onRemove}>
			<i aria-hidden="true" class="ph-duotone ph-trash"></i>
			{m.documentFieldRemove()}
		</button>
	</div>

	<label class="floating-label">
		<span>{m.documentFieldLabel()}</span>
		<textarea
			class="textarea textarea-sm w-full"
			rows="2"
			value={field.label}
			oninput={(event) => onChange({ ...field, label: event.currentTarget.value })}></textarea>
	</label>
	<label class="floating-label">
		<span>{m.documentFieldHelp()}</span>
		<textarea
			class="textarea textarea-sm w-full"
			rows="2"
			placeholder={m.documentFieldHelp()}
			value={field.help ?? ''}
			oninput={(event) => setHelp(event.currentTarget.value)}></textarea>
	</label>
	<label class="label text-sm">
		<input
			type="checkbox"
			class="toggle toggle-sm"
			checked={field.required}
			onchange={(event) => onChange({ ...field, required: event.currentTarget.checked })}
		/>
		{m.documentFieldRequired()}
	</label>

	{#if field.fieldType === 'checkbox'}
		<label class="label text-sm">
			<input
				type="checkbox"
				class="toggle toggle-sm"
				checked={field.consent ?? false}
				onchange={(event) => onChange({ ...field, consent: event.currentTarget.checked })}
			/>
			{m.documentFieldConsent()}
		</label>
	{:else if field.fieldType === 'choice'}
		<label class="label text-sm">
			<input
				type="checkbox"
				class="toggle toggle-sm"
				checked={field.multiple}
				onchange={(event) => onChange({ ...field, multiple: event.currentTarget.checked })}
			/>
			{m.documentFieldMultiple()}
		</label>
		<ChoiceOptions {field} {onChange} />
	{:else if field.fieldType === 'text'}
		<label class="label text-sm">
			<input
				type="checkbox"
				class="toggle toggle-sm"
				checked={field.multiline}
				onchange={(event) => onChange({ ...field, multiline: event.currentTarget.checked })}
			/>
			{m.documentFieldMultiline()}
		</label>
		<label class="floating-label">
			<span>{m.documentFieldMaxLength()}</span>
			<input
				type="number"
				class="input input-sm w-full"
				min="1"
				max="10000"
				value={field.maxLength}
				oninput={(event) =>
					onChange({ ...field, maxLength: numberOf(event.currentTarget.value) ?? 1 })}
			/>
		</label>
	{:else if field.fieldType === 'number'}
		<label class="label text-sm">
			<input
				type="checkbox"
				class="toggle toggle-sm"
				checked={field.integer}
				onchange={(event) => onChange({ ...field, integer: event.currentTarget.checked })}
			/>
			{m.documentFieldInteger()}
		</label>
		<FieldBounds {field} {onChange} />
	{:else}
		<FieldBounds {field} {onChange} />
	{/if}

	{#if field.fieldType === 'checkbox'}
		<label class="floating-label">
			<span>{m.documentFieldMeaning()}</span>
			<MeaningSelect meaning={field.meaning} onChange={setMeaning} />
		</label>
		<p class="text-xs opacity-70">{m.documentFieldMeaningHint()}</p>
	{/if}

	<ConditionBuilder condition={field.condition} fields={fieldsBefore} onChange={setCondition} />
</div>
