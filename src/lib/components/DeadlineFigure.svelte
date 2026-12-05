<!--
	@component
	A deadline as one figure of a `<dl>`: its label, the day in the conference's time zone, and a
	mark once it passed (payment and documents).
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { deadlineState, formatDeadlineDay } from '#lib/helpers/deadline';

	interface Props {
		label: string;
		deadline: Date;
		/** The conference's time zone, which the deadline's day is read in. */
		timezone: string;
		testId?: string;
	}

	let { label, deadline, timezone, testId }: Props = $props();

	const overdue = $derived(deadlineState({ deadline, now: new Date() }) === 'overdue');
</script>

<div class="bg-base-200 flex flex-col gap-1 p-4" data-testid={testId}>
	<dt class="text-sm">{label}</dt>
	<dd class="text-primary flex flex-wrap items-center gap-2 text-xl font-bold">
		{formatDeadlineDay({ deadline, timezone, locale: getLocale() })}
		{#if overdue}
			<span class="badge badge-warning">{m.paymentDeadlineOverdue()}</span>
		{/if}
	</dd>
</div>
