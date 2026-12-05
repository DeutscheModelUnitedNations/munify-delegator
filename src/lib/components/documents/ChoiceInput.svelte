<!--
	@component
	A choice field: radio buttons for one option, checkboxes for several.
-->
<script lang="ts">
	import type { AnswerValue } from '#lib/documents/conditions';
	import type { DocumentField } from '#lib/documents/schema';
	import FieldLabel from './FieldLabel.svelte';
	import { selectedOptions, toggledOption } from './fieldInput';

	interface Props {
		field: Extract<DocumentField, { fieldType: 'choice' }>;
		/** The group's name. */
		name: string;
		value: AnswerValue | undefined;
		disabled: boolean;
		describedBy: string | undefined;
		onChange: (value: AnswerValue | undefined) => void;
	}

	let { field, name, value, disabled, describedBy, onChange }: Props = $props();

	const selected = $derived(selectedOptions(value));
	const type = $derived(field.multiple ? 'checkbox' : 'radio');
</script>

<fieldset class="fieldset" aria-describedby={describedBy}>
	<legend class="fieldset-legend whitespace-pre-line">
		<FieldLabel label={field.label} required={field.required} />
	</legend>
	{#each field.options as option (option.optionId)}
		<label class="flex cursor-pointer items-center gap-3">
			<input
				{type}
				class={type}
				{name}
				checked={selected.includes(option.optionId)}
				{disabled}
				onchange={() => onChange(toggledOption({ field, selected, optionId: option.optionId }))}
			/>
			{option.label}
		</label>
	{/each}
</fieldset>
