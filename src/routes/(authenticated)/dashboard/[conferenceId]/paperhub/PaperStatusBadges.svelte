<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import {
		SUBMITTED_PAPER_STATUSES,
		paperStatusLook,
		type PaperStatusCounts
	} from '#lib/helpers/paperLooks';

	interface Props {
		counts: PaperStatusCounts;
		size?: 'default' | 'small';
		blur?: boolean;
	}

	let { counts, size = 'default', blur = false }: Props = $props();

	const chips = $derived(
		SUBMITTED_PAPER_STATUSES.map((status) => {
			const look = paperStatusLook(status);
			return { tip: look.label, icon: look.icon, color: look.text, count: counts[status] };
		})
	);
</script>

<!-- Counts per status; empty ones fade out so the ones with work stand out -->
<div class="flex items-center {size === 'small' ? 'gap-2' : 'gap-3'} tabular-nums">
	<div class="tooltip tooltip-left" data-tip={m.total()}>
		<span
			class="flex items-center gap-1 text-base-content/70 {size === 'small'
				? 'text-xs'
				: 'text-sm'}"
		>
			<i aria-hidden="true" class="ph-duotone ph-file-text"></i>
			<span class="sr-only">{m.total()}:</span>
			<span class:blur-sm={blur} class:select-none={blur}>{counts.total}</span>
		</span>
	</div>
	{#each chips as chip (chip.icon)}
		<div class="tooltip tooltip-left" data-tip={chip.tip}>
			<span
				class="flex items-center gap-1 {chip.color} {size === 'small'
					? 'text-xs'
					: 'text-sm'} {chip.count === 0 ? 'opacity-30' : 'font-semibold'}"
			>
				<i aria-hidden="true" class="ph-duotone {chip.icon}"></i>
				<span class="sr-only">{chip.tip}:</span>
				<span class:blur-sm={blur} class:select-none={blur}>{chip.count}</span>
			</span>
		</div>
	{/each}
</div>
