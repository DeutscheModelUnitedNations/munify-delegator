<!--
	@component
	A select of earlier fields a condition rule reads.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import type { DocumentField } from '#lib/documents/schema';

	interface Props {
		fields: readonly DocumentField[];
		value: string;
		onChange: (fieldId: string) => void;
	}

	let { fields, value, onChange }: Props = $props();
</script>

<select
	class="select select-sm w-full"
	aria-label={m.documentConditionField()}
	{value}
	onchange={(event) => onChange(event.currentTarget.value)}
>
	{#each fields as field (field.fieldId)}
		<option value={field.fieldId}>{field.label}</option>
	{/each}
</select>
