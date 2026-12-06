<!--
	@component
	The two answers to a yes/no part of a condition rule, side by side as a segmented control.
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
	const name = $props.id();
</script>

<div class="join w-full" role="radiogroup" aria-label={label}>
	{#each [{ answer: true, text: yes }, { answer: false, text: no }] as option (option.answer)}
		<input
			type="radio"
			{name}
			class="join-item btn btn-sm flex-1 font-normal"
			aria-label={option.text}
			checked={value === option.answer}
			onchange={() => onChange(option.answer)}
		/>
	{/each}
</div>
