<!--
	@component
	What a field's type adds to the panel's answer section: options of a choice, length and lines of
	a text, whole numbers and bounds of a number, bounds of a date.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import type { DocumentField } from '#lib/documents/schema';
	import ChoiceOptions from './ChoiceOptions.svelte';
	import FieldBounds from './FieldBounds.svelte';
	import PanelToggle from './PanelToggle.svelte';

	interface Props {
		field: DocumentField;
		/** Whether it sits inside a sentence (a text there is one line). */
		inline: boolean;
		onChange: (field: DocumentField) => void;
		/** Paths of values the field cannot store yet, marked with the note `noteId`. */
		unstorable: ReadonlySet<string>;
		/** The options whose labels cannot be stored yet. */
		invalidOptions: ReadonlySet<number>;
		noteId: string;
	}

	let { field, inline, onChange, unstorable, invalidOptions, noteId }: Props = $props();
	const change = (next: DocumentField) => onChange(next);

	/** The attributes marking an input whose value the field cannot store yet. */
	const invalid = (path: string) =>
		unstorable.has(path) ? { 'aria-invalid': true, 'aria-describedby': noteId } : {};
	/** A number input's value; NaN when empty, which the field cannot store. */
	const numberOf = (value: string) => (value.trim() === '' ? Number.NaN : Number(value));
</script>

{#if field.fieldType === 'choice'}
	<PanelToggle
		label={m.documentFieldMultiple()}
		checked={field.multiple}
		onChange={(multiple) => change({ ...field, multiple })}
	/>
	<ChoiceOptions {field} onChange={change} invalid={invalidOptions} {noteId} />
{:else if field.fieldType === 'text'}
	{#if !inline}
		<PanelToggle
			label={m.documentFieldMultiline()}
			checked={field.multiline}
			onChange={(multiline) => change({ ...field, multiline })}
		/>
	{/if}
	<label class="floating-label">
		<span>{m.documentFieldMaxLength()}</span>
		<input
			type="number"
			class={['input input-sm w-full', unstorable.has('maxLength') && 'input-error']}
			min="1"
			max="10000"
			step="1"
			{...invalid('maxLength')}
			value={Number.isNaN(field.maxLength) ? '' : field.maxLength}
			oninput={(event) => change({ ...field, maxLength: numberOf(event.currentTarget.value) })}
		/>
	</label>
{:else if field.fieldType === 'number'}
	<PanelToggle
		label={m.documentFieldInteger()}
		checked={field.integer}
		onChange={(integer) => change({ ...field, integer })}
	/>
	<FieldBounds {field} onChange={change} />
{:else if field.fieldType === 'date'}
	<FieldBounds {field} onChange={change} />
{/if}
