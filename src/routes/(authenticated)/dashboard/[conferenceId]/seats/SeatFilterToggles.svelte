<!--
	@component
	A labelled row of toggle buttons for the seat overview's filters, in the look of `FilterChips`.
-->
<script lang="ts">
	interface Toggle {
		key: string;
		label: string;
		/** Spoken after an abbreviated label */
		longLabel?: string;
		pressed: boolean;
		onToggle: () => void;
	}

	let { legend, toggles }: { legend: string; toggles: Toggle[] } = $props();
</script>

<fieldset class="flex flex-col gap-2">
	<legend class="pb-2 font-bold">{legend}</legend>
	<div class="flex flex-wrap gap-1">
		{#each toggles as toggle (toggle.key)}
			<button
				type="button"
				class={[
					'btn min-w-11 font-medium',
					toggle.pressed ? 'btn-primary' : 'btn-ghost bg-base-content/5 hover:bg-base-content/10'
				]}
				aria-pressed={toggle.pressed}
				title={toggle.longLabel}
				onclick={toggle.onToggle}
			>
				{toggle.label}
				{#if toggle.longLabel}
					<span class="sr-only">{toggle.longLabel}</span>
				{/if}
			</button>
		{/each}
	</div>
</fieldset>
