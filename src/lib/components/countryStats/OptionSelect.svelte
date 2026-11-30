<script lang="ts">
	/** A small labelled select of the comparison (country, committee, indicator) */
	interface Props {
		label: string;
		value: string | undefined;
		options: { value: string; label: string }[];
		onchange: (value: string) => void;
	}

	let { label, value, options, onchange }: Props = $props();
</script>

<label class="flex flex-col gap-1">
	<span class="text-base-content/60 text-xs">{label}</span>
	<select
		class="select select-sm w-full sm:w-64"
		{value}
		onchange={(event) => onchange(event.currentTarget.value)}
	>
		{#each options as option (option.value)}
			<option value={option.value}>{option.label}</option>
		{/each}
	</select>
</label>
