<!--
	@component
	Until when the documents are to be done (the conference's postal deadline, which a minor's
	guardian sheet must arrive by), as a row in the first step; nothing for no deadline.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { deadlineState, formatDeadlineDay } from '#lib/helpers/deadline';

	interface Props {
		deadline: Date | null;
		/** The conference's time zone, which the deadline's day is read in. */
		timezone: string;
	}

	let { deadline, timezone }: Props = $props();

	const overdue = $derived(
		deadline ? deadlineState({ deadline, now: new Date() }) === 'overdue' : false
	);
</script>

{#if deadline}
	<div
		class={['rounded-box flex items-center gap-3 p-3', overdue ? 'bg-warning/10' : 'bg-base-200']}
		data-testid="postal-deadline"
	>
		<span
			class={[
				'grid size-10 shrink-0 place-items-center rounded-full',
				overdue ? 'bg-warning/20 text-warning' : 'bg-primary/15 text-primary'
			]}
		>
			<i aria-hidden="true" class="ph-duotone ph-calendar-check text-xl"></i>
		</span>
		<div class="flex flex-col">
			<span class="text-base-content/70 text-sm">{m.postalInfoDeadline()}</span>
			<span class="flex flex-wrap items-center gap-2 font-bold">
				{formatDeadlineDay({ deadline, timezone, locale: getLocale() })}
				{#if overdue}
					<span class="badge badge-warning badge-sm">{m.paymentDeadlineOverdue()}</span>
				{/if}
			</span>
		</div>
	</div>
{/if}
