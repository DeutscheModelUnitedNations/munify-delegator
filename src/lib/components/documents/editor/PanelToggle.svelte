<!--
	@component
	A switch in the panel beside the documents editor, as a settings row: what it does on the left,
	the toggle on the right.
-->
<script lang="ts">
	interface Props {
		label: string;
		checked: boolean;
		onChange: (checked: boolean) => void;
	}

	let { label, checked, onChange }: Props = $props();
</script>

<label class="flex cursor-pointer items-center justify-between gap-3 text-sm">
	<span>{label}</span>
	<input
		type="checkbox"
		class="toggle toggle-sm toggle-primary shrink-0"
		{checked}
		onchange={(event) => onChange(event.currentTarget.checked)}
	/>
</label>
