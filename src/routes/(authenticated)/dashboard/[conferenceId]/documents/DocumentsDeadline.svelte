<!--
	@component
	Until when the documents are to be done (the conference's postal deadline, which a minor's
	guardian sheet must arrive by), as a tear-off calendar sheet with the days left below; turns
	to warning colours once passed. Nothing for no deadline.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { daysUntilDeadline, deadlineSheet, formatDeadlineDay } from '#lib/helpers/deadline';

	interface Props {
		deadline: Date | null;
		/** The conference's time zone, which the deadline's day is read in. */
		timezone: string;
	}

	let { deadline, timezone }: Props = $props();

	const now = new Date();
	const days = $derived(deadline ? daysUntilDeadline({ deadline, now, timezone }) : 0);
	const overdue = $derived(deadline ? new Date(deadline).getTime() < now.getTime() : false);
	const sheet = $derived(
		deadline ? deadlineSheet({ deadline, timezone, locale: getLocale() }) : undefined
	);
	/** The last two weeks as dots, the passed ones filled: how close it is, at a glance. */
	const DOTS = 14;
	const filled = $derived(Math.min(DOTS, Math.max(0, DOTS - days)));
	const left = $derived(
		days === 0
			? m.deadlineToday()
			: days === 1
				? m.deadlineOneDayLeft()
				: m.deadlineDaysLeft({ count: days })
	);
</script>

{#if deadline && sheet}
	<div class="flex flex-col items-center gap-4" data-testid="postal-deadline">
		<span
			class="text-base-content/60 flex items-center gap-1.5 text-xs font-semibold tracking-widest uppercase"
		>
			<i aria-hidden="true" class="ph-duotone ph-hourglass-medium text-sm"></i>
			{m.postalInfoDeadline()}
		</span>

		<div
			class="relative w-44 rotate-2 transition-transform hover:rotate-0 motion-reduce:transition-none"
		>
			<!-- the binding rings -->
			<div aria-hidden="true" class="absolute -top-2 inset-x-0 z-10 flex justify-center gap-16">
				<span class="bg-base-content/30 ring-base-100 h-4 w-2 rounded-full ring-4"></span>
				<span class="bg-base-content/30 ring-base-100 h-4 w-2 rounded-full ring-4"></span>
			</div>
			<!-- a sheet behind, as if more were left on the pad -->
			<div
				aria-hidden="true"
				class="bg-base-200 border-base-300 rounded-box absolute inset-0 translate-x-1.5 translate-y-1.5 -rotate-3 border"
			></div>
			<div
				class="bg-base-100 border-base-300 rounded-box relative overflow-hidden border shadow-lg"
			>
				<div
					class={[
						'py-2 text-center text-sm font-bold tracking-widest uppercase',
						overdue ? 'bg-warning text-warning-content' : 'bg-primary text-primary-content'
					]}
				>
					{sheet.month}
				</div>
				<div class="flex flex-col items-center px-3 pt-2 pb-3">
					<span
						class={[
							'text-6xl leading-none font-black tabular-nums',
							overdue ? 'text-warning' : 'text-base-content'
						]}
					>
						{sheet.day}
					</span>
					<span class="text-base-content/70 mt-1 text-sm font-medium">{sheet.weekday}</span>
					<span class="text-base-content/50 text-xs tabular-nums">
						{formatDeadlineDay({ deadline, timezone, locale: getLocale() })}
					</span>
				</div>
				<!-- the perforation to tear it off along -->
				<div aria-hidden="true" class="border-base-300 mx-2 border-t-2 border-dotted"></div>
				<div class="px-3 py-2 text-center text-xs font-semibold">
					{#if overdue}
						<span class="text-warning">{m.paymentDeadlineOverdue()}</span>
					{:else if days === 0}
						<span class="text-warning">{m.deadlineToday()}</span>
					{:else}
						<span class="text-base-content/70">{left}</span>
					{/if}
				</div>
			</div>
		</div>

		{#if !overdue}
			<div class="flex gap-1" role="img" aria-label={left} title={left}>
				{#each { length: DOTS }, index (index)}
					<span
						class={[
							'size-1.5 rounded-full',
							index < filled ? (days <= 3 ? 'bg-warning' : 'bg-primary') : 'bg-base-content/15'
						]}
					></span>
				{/each}
			</div>
		{/if}
	</div>
{/if}
