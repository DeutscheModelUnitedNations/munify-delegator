<!--
	@component
	The options of a choice field: their labels and meanings, added and removed (one always stays).
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { withOption } from '#lib/documents/editing';
	import type { DocumentField } from '#lib/documents/schema';
	import MeaningSelect from './MeaningSelect.svelte';

	type ChoiceField = Extract<DocumentField, { fieldType: 'choice' }>;

	let { field, onChange }: { field: ChoiceField; onChange: (field: ChoiceField) => void } =
		$props();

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

<fieldset class="fieldset">
	<legend class="fieldset-legend">{m.documentFieldOptions()}</legend>
	<ul class="flex flex-col gap-2">
		{#each field.options as option, index (option.optionId)}
			<li class="bg-base-200 rounded-box flex flex-col gap-1 p-2">
				<div class="flex items-center gap-1">
					<input
						class="input input-sm flex-1"
						aria-label={m.documentFieldOptionLabel()}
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
				</div>
				<MeaningSelect
					class="select select-xs"
					label={m.documentFieldMeaning()}
					meaning={option.meaning}
					onChange={(meaning) =>
						setOptions(withOption({ options: field.options, index, meaning: meaning ?? null }))}
				/>
			</li>
		{/each}
	</ul>
	<button type="button" class="btn btn-ghost btn-sm self-start" onclick={addOption}>
		<i aria-hidden="true" class="ph-duotone ph-plus"></i>
		{m.documentFieldOptionAdd()}
	</button>
</fieldset>
