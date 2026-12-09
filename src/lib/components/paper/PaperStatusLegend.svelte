<script lang="ts">
	/** The legend below a `PaperStatusBar`: each status's colour and label, with its count if asked. */
	interface Props {
		segments: readonly { status: string; label: string; bg: string; count: number }[];
		/** Each status's number after its label. */
		counts: boolean;
		/** Smaller text, beside a thin bar. */
		small: boolean;
		/** Blur the numbers, as focus mode does. */
		blur: boolean;
	}

	let { segments, counts, small, blur }: Props = $props();
</script>

<div
	class={[
		'text-base-content/70 mt-2 flex flex-wrap gap-x-4 gap-y-1',
		small ? 'text-xs' : 'text-sm'
	]}
>
	{#each segments as segment (segment.status)}
		<span class="flex items-center gap-1">
			<span class="rounded-field inline-block h-3 w-3 {segment.bg}"></span>
			{segment.label}
			{#if counts}
				<span class:blur-sm={blur} class:select-none={blur}>({segment.count})</span>
			{/if}
		</span>
	{/each}
</div>
