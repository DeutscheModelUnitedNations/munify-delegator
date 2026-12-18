<script lang="ts">
	import { m } from '#lib/paraglide/messages';

	/**
	 * A search field of the boards: a spinner while its results are on their way, a cross to clear
	 * it (the browser's own cross is hidden, it would show twice).
	 */
	interface Props {
		value: string;
		placeholder: string;
		label: string;
		searching: boolean;
		small?: boolean;
		onInput: (value: string) => void;
		onClear: () => void;
	}

	let { value, placeholder, label, searching, small = false, onInput, onClear }: Props = $props();
</script>

<label class="input w-full" class:input-sm={small}>
	<i aria-hidden="true" class="ph-duotone ph-magnifying-glass opacity-60"></i>
	<input
		type="search"
		class="grow [&::-webkit-search-cancel-button]:hidden"
		{placeholder}
		aria-label={label}
		{value}
		oninput={(e) => onInput(e.currentTarget.value)}
	/>
	{#if searching}
		<span class="loading loading-xs loading-spinner" aria-hidden="true"></span>
	{/if}
	{#if value}
		<button
			type="button"
			class="btn btn-square btn-ghost btn-xs"
			aria-label={m.a11yClearSearch()}
			onclick={onClear}
		>
			<i aria-hidden="true" class="ph-duotone ph-x"></i>
		</button>
	{/if}
</label>
