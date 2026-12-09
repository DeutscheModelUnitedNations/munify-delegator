<script lang="ts">
	import type { PaperstatusEnum } from '#lib/api/rumbleClient/client';
	import PaperStatusLegend from './PaperStatusLegend.svelte';
	import {
		SUBMITTED_PAPER_STATUSES,
		paperStatusLook,
		type PaperStatusCounts
	} from '#lib/helpers/paperLooks';

	interface Props {
		/** Papers per status (`countPaperStatuses`); statuses left out count as none. */
		counts: Partial<Omit<PaperStatusCounts, 'total'>>;
		/** Which statuses the bar shows, in this order. */
		statuses?: readonly PaperstatusEnum[];
		/** `large`: a tall bar with icon and count in each share; `thin`: a slim line. */
		size?: 'large' | 'thin';
		/** A legend below; `counts` adds each status's number. */
		legend?: 'none' | 'labels' | 'counts';
		/** Blur the numbers, as focus mode does. */
		blur?: boolean;
		/** Shown (as a grey line) when there is nothing to count; nothing by default. */
		empty?: boolean;
		tourAnchor?: string;
	}

	let {
		counts,
		statuses = SUBMITTED_PAPER_STATUSES,
		size = 'large',
		legend = 'labels',
		blur = false,
		empty = false,
		tourAnchor
	}: Props = $props();

	const large = $derived(size === 'large');
	const segments = $derived(
		statuses.map((status, index) => {
			const look = paperStatusLook(status);
			// the left half's tooltips open to the right, the right half's to the left
			const side = index < statuses.length / 2 ? 'tooltip-right' : 'tooltip-left';
			const inside = large
				? `flex items-center justify-center gap-2 transition-all ${look.onBg}`
				: '';
			return {
				status,
				count: counts[status] ?? 0,
				...look,
				class: `tooltip ${look.bg} ${side} ${inside}`
			};
		})
	);
	const shown = $derived(segments.filter((segment) => segment.count > 0));
	const total = $derived(segments.reduce((sum, segment) => sum + segment.count, 0));
	/** What the bar says, for screen readers (the tooltips are hover-only). */
	const summary = $derived(shown.map((segment) => `${segment.label}: ${segment.count}`).join(', '));
	const barClass = $derived(large ? 'h-9 rounded-box' : 'h-2 rounded-full');
</script>

{#if total > 0 || empty}
	<div data-tour={tourAnchor}>
		<div
			class="flex w-full overflow-hidden {barClass}"
			role="img"
			aria-label={summary || undefined}
		>
			{#if total === 0}
				<div class="bg-base-300 w-full"></div>
			{/if}
			{#each shown as segment (segment.status)}
				<div
					class={segment.class}
					style="width: {(segment.count / total) * 100}%"
					data-tip="{segment.label}: {segment.count}"
				>
					{#if large}
						<i aria-hidden="true" class="ph-duotone {segment.icon}"></i>
						<span class="text-sm font-medium" class:blur-sm={blur} class:select-none={blur}>
							{segment.count}
						</span>
					{/if}
				</div>
			{/each}
		</div>
		{#if legend !== 'none'}
			<PaperStatusLegend {segments} counts={legend === 'counts'} small={!large} {blur} />
		{/if}
	</div>
{/if}
