<!--
	@component
	The payment's state and the way to the payment page. Nothing to pay with (no account, no
	reference): the page guides through it, and the card must not cut that short.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { client } from '#lib/api/rumbleClient/client';
	import StatusChecklist from '#lib/components/dashboard/StatusChecklist.svelte';
	import { participantFacingStatus } from '#lib/helpers/administrativeStatus';
	import { m } from '#lib/paraglide/messages';
	import WidgetAction from './WidgetAction.svelte';
	import WidgetFindIt from './WidgetFindIt.svelte';
	import WidgetPrivate from './WidgetPrivate.svelte';
	import { deadlineHint } from './widgetDates';
	import type { WidgetContext } from './widgetContext';

	let { conferenceId, participantId, live }: WidgetContext = $props();

	const [conference, rows] = $derived(
		await Promise.all([
			client.liveQuery.conference({
				__args: { id: conferenceId },
				unlockPayments: true,
				paymentDeadline: true,
				timezone: true
			}),
			participantId
				? client.liveQuery.conferenceParticipants({
						__args: { where: { id: { eq: participantId } } },
						paymentStatus: true
					})
				: []
		])
	);
	const row = $derived(rows.at(0));
	const steps = $derived(
		row
			? [
					{
						task: m.payment(),
						status: conference.unlockPayments
							? participantFacingStatus(row.paymentStatus)
							: ('NOT_YET_POSSIBLE' as const),
						hint: conference.unlockPayments
							? deadlineHint({
									deadline: conference.paymentDeadline,
									timezone: conference.timezone
								})
							: undefined
					}
				]
			: []
	);
</script>

{#if row}
	<StatusChecklist {steps} legend={false} />
{:else}
	<WidgetPrivate />
{/if}
<WidgetFindIt path={m.chatWidgetPathPayment()} />
<div class="flex flex-wrap gap-2">
	<WidgetAction
		{live}
		primary
		icon="hand-coins"
		label={m.chatWidgetToPayment()}
		href={resolve(`dashboard/${conferenceId}/payment`)}
	/>
</div>
