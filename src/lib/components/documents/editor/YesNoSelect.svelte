<!--
	@component
	A select between two answers to a yes/no part of a condition rule.
-->
<script lang="ts">
	interface Props {
		label: string;
		value: boolean;
		yes: string;
		no: string;
		onChange: (value: boolean) => void;
	}

	let { label, value, yes, no, onChange }: Props = $props();
</script>

<select
	class="select select-sm w-full"
	aria-label={label}
	value={value ? 'yes' : 'no'}
	onchange={(event) => onChange(event.currentTarget.value === 'yes')}
>
	<option value="yes">{yes}</option>
	<option value="no">{no}</option>
</select>
