<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import GuaranteeItems from './GuaranteeItems.svelte';
	import type { CollectiveGroupProblem, GuaranteedSeatCount, GuaranteeShare } from './schoolRules';
	import { splitGroupText, withoutSeatText, type SupervisorNames } from './schoolRuleTexts';

	/**
	 * The broken school rules as a small card beside the board's pool (see `SchoolRuleWarnings`).
	 * Folded by default (the first groups, one line each) so the pool above keeps its room; unfolded
	 * it lists everything with who goes without a seat and scrolls inside the board's column.
	 */
	interface Props {
		splitGroups: readonly CollectiveGroupProblem[];
		names: SupervisorNames;
		overGuarantee: readonly GuaranteedSeatCount[];
		/** All Auslandsschulen together past their share of the seats */
		overShare: GuaranteeShare | null;
		guaranteeLimit: number;
		class?: string;
	}

	let {
		splitGroups,
		names,
		overGuarantee,
		overShare,
		guaranteeLimit,
		class: className = ''
	}: Props = $props();

	/** How many split groups show while folded. */
	const FOLDED = 2;
	let expanded = $state(false);
	const guaranteeCount = $derived(overGuarantee.length + (overShare ? 1 : 0));
	const total = $derived(splitGroups.length + guaranteeCount);
	const shown = $derived(expanded ? splitGroups : splitGroups.slice(0, FOLDED));
	// folded, the guarantees show only when no split group takes the room
	const showGuarantees = $derived(expanded || splitGroups.length === 0);
	const hiddenCount = $derived(total - shown.length - (showGuarantees ? guaranteeCount : 0));
	const hasDetails = $derived(splitGroups.some((problem) => withoutSeatText(problem)));
	const foldable = $derived(hiddenCount > 0 || hasDetails);
	const toggleLabel = $derived.by(() => {
		if (expanded) return m.showLess();
		return hiddenCount > 0 ? m.schoolRulesShowAll({ count: total }) : m.showMore();
	});
	// unfolded, the card may take most of the board's column and scrolls inside it
	const sizeClass = $derived(expanded ? 'xl:max-h-[70%] xl:min-h-0 xl:shrink' : '');
	const listClass = $derived(expanded ? 'gap-2 overflow-y-auto' : 'gap-1');
	const textClass = $derived(expanded ? '' : 'line-clamp-2');
</script>

<section
	class="card bg-base-100 border-warning/50 shrink-0 border shadow-sm {sizeClass} {className}"
	aria-label={m.schoolRulesTitle()}
>
	<div class="card-body min-h-0 gap-1.5 p-3">
		<div class="flex items-center justify-between gap-2">
			<h3 class="flex items-center gap-2 font-semibold">
				<i aria-hidden="true" class="ph-duotone ph-graduation-cap text-warning"></i>
				{m.schoolRulesTitle()}
				<span class="badge badge-warning badge-soft badge-sm">{total}</span>
			</h3>
			{#if foldable}
				<button
					class="btn btn-ghost btn-xs"
					aria-expanded={expanded}
					onclick={() => (expanded = !expanded)}
				>
					<i
						aria-hidden="true"
						class="ph-duotone ph-caret-down transition-transform {expanded ? 'rotate-180' : ''}"
					></i>
					{toggleLabel}
				</button>
			{/if}
		</div>
		<ul class="flex min-h-0 flex-col text-sm {listClass}">
			{#each shown as problem (problem.group.key)}
				{@const withoutSeat = withoutSeatText(problem)}
				<li class="flex flex-col">
					<span class={textClass}>{splitGroupText({ problem, names })}</span>
					{#if expanded && withoutSeat}
						<span class="text-base-content/60 text-xs">{withoutSeat}</span>
					{/if}
				</li>
			{/each}
			{#if showGuarantees}
				<GuaranteeItems {overGuarantee} {overShare} {guaranteeLimit} />
			{/if}
		</ul>
	</div>
</section>
