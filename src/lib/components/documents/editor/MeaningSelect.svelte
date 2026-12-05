<!--
	@component
	Picks what a checkbox or option means (`#lib/documents/meanings`), or nothing.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { FIELD_MEANINGS, type FieldMeaning } from '#lib/documents/meanings';
	import { meaningLabel } from '../labels';

	interface Props {
		meaning: FieldMeaning | undefined;
		onChange: (meaning: FieldMeaning | undefined) => void;
		class?: string;
		label?: string;
	}

	let { meaning, onChange, class: className = 'select select-sm w-full', label }: Props = $props();
</script>

<select
	class={className}
	aria-label={label}
	value={meaning ?? ''}
	onchange={(event) => {
		const value = event.currentTarget.value;
		onChange(FIELD_MEANINGS.find((candidate) => candidate === value));
	}}
>
	<option value="">{m.documentFieldNoMeaning()}</option>
	{#each FIELD_MEANINGS as option (option)}
		<option value={option}>{meaningLabel[option]()}</option>
	{/each}
</select>
