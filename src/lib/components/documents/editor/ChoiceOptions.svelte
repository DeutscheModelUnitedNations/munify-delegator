<!--
	@component
	The options of a choice field: their labels, added and removed (one always stays).
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { withOption } from '#lib/documents/editing';
	import type { DocumentField } from '#lib/documents/schema';

	type ChoiceField = Extract<DocumentField, { fieldType: 'choice' }>;

	let {
		field,
		onChange,
		invalid = new Set(),
		noteId
	}: {
		field: ChoiceField;
		onChange: (field: ChoiceField) => void;
		/** The options whose label cannot be stored (empty). */
		invalid?: ReadonlySet<number>;
		/** The note saying so, which those inputs point at. */
		noteId?: string;
	} = $props();

	const setOptions = (options: ChoiceField['options']) => onChange({ ...field, options });

	function addOption() {
		setOptions([
			...field.options,
			{
				optionId: crypto.randomUUID(),
				label: m.documentFieldOptionNew({ number: field.options.length + 1 })
			}
		]);
	}
</script>

<fieldset class="flex flex-col gap-2">
	<legend class="float-left mb-2 w-full text-sm">{m.documentFieldOptions()}</legend>
	<ul class="flex flex-col gap-2">
		{#each field.options as option, index (option.optionId)}
			<li class="flex items-center gap-1">
				<input
					class={['input input-sm flex-1', invalid.has(index) && 'input-error']}
					aria-label={m.documentFieldOptionLabel()}
					aria-invalid={invalid.has(index) || undefined}
					aria-describedby={invalid.has(index) ? noteId : undefined}
					value={option.label}
					oninput={(event) =>
						setOptions(
							withOption({ options: field.options, index, label: event.currentTarget.value })
						)}
				/>
				<button
					type="button"
					class="btn btn-ghost btn-sm btn-square"
					aria-label={m.documentFieldOptionRemove()}
					title={m.documentFieldOptionRemove()}
					disabled={field.options.length <= 1}
					onclick={() => setOptions(field.options.filter((_, i) => i !== index))}
				>
					<i aria-hidden="true" class="ph-duotone ph-trash"></i>
				</button>
			</li>
		{/each}
	</ul>
	<button
		type="button"
		class="btn btn-sm btn-ghost border-base-300 w-full border-dashed font-normal"
		onclick={addOption}
	>
		<i aria-hidden="true" class="ph-duotone ph-plus"></i>
		{m.documentFieldOptionAdd()}
	</button>
</fieldset>
