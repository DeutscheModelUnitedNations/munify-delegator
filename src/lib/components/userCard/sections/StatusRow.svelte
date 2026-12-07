<script lang="ts" generics="S">
	import type { Snippet } from 'svelte';
	import StateMenu, { type StatusOption } from '../ui/StateMenu.svelte';

	/**
	 * One status of a person, as it stands (in a `Section`'s header): its state, changed in a menu,
	 * and while it is open the button that settles it beside it.
	 */
	interface Props {
		/** What the state is of, for its name */
		title: string;
		active: S;
		options: StatusOption<S>[];
		change: (status: S) => Promise<void>;
		/** Beside the state */
		extra?: Snippet;
	}

	let { title, active, options, change, extra }: Props = $props();

	/** The state that settles it, if it is not settled */
	const done = $derived(
		options.find((option) => option.tone === 'success' && option.value !== active)
	);

	let pending = $state(false);

	async function select(value: S) {
		pending = true;
		try {
			await change(value);
		} finally {
			pending = false;
		}
	}
</script>

<!-- One pill: the state, which opens the menu, and while open the step that settles it -->
<span class="flex flex-wrap items-center gap-x-3 gap-y-1">
	<span
		class="rounded-field border-base-content/15 inline-flex items-stretch overflow-hidden border"
	>
		<StateMenu name={title} {active} {options} disabled={pending} onSelect={select} attached />
		{#if done}
			{@const option = done}
			<button
				type="button"
				class="border-base-content/15 text-success hover:bg-success/15 flex cursor-pointer items-center gap-1.5 border-l px-3 py-2.5 text-sm font-medium transition-colors disabled:opacity-50"
				aria-label="{title}: {option.label}"
				disabled={pending}
				onclick={() => select(option.value)}
			>
				<i
					aria-hidden="true"
					class={pending ? 'ph-fill ph-spinner-gap animate-spin' : 'ph-duotone ph-check-circle'}
				></i>
				{option.label}
			</button>
		{/if}
	</span>
	{@render extra?.()}
</span>
