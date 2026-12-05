<!--
	@component
	The smallest and largest answer of a number or date field.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import type { DocumentField } from '#lib/documents/schema';

	type BoundedField = Extract<DocumentField, { fieldType: 'number' | 'date' }>;

	let { field, onChange }: { field: BoundedField; onChange: (field: BoundedField) => void } =
		$props();

	const BOUNDS = [
		{ key: 'min', label: () => m.documentFieldMin() },
		{ key: 'max', label: () => m.documentFieldMax() }
	] as const;

	function set({ key, raw }: { key: 'min' | 'max'; raw: string }) {
		const empty = raw.trim() === '';
		if (field.fieldType === 'number')
			onChange({ ...field, [key]: empty ? undefined : Number(raw) });
		else onChange({ ...field, [key]: empty ? undefined : raw });
	}
</script>

<div class="grid grid-cols-2 gap-2">
	{#each BOUNDS as { key, label } (key)}
		<label class="floating-label">
			<span>{label()}</span>
			<input
				type={field.fieldType}
				class="input input-sm w-full"
				placeholder={label()}
				value={field[key] ?? ''}
				oninput={(event) => set({ key, raw: event.currentTarget.value })}
			/>
		</label>
	{/each}
</div>
