<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { client } from '#lib/api/rumbleClient/client';
	import { formatMoney } from '#lib/helpers/paymentFormat';
	import { transfersHintOf } from '#lib/helpers/onItsWayHints';

	/**
	 * The money said to be on its way, and how much of it is overdue, with the way to the statistics.
	 * Nothing while nobody said they transferred.
	 */
	let { conferenceId, currency }: { conferenceId: string; currency: string } = $props();

	const stats = $derived(
		await client.query.getConferenceStatistics({
			__args: { conferenceId },
			paymentTransfers: {
				inTransitCount: true,
				inTransitAmount: true,
				overdueCount: true,
				overdueAmount: true,
				overdueAfterDays: true
			}
		})
	);
	const transfers = $derived(transfersHintOf(stats?.paymentTransfers));
	const money = (amount: number) => formatMoney({ amount, currency, locale: getLocale() });
</script>

{#if transfers}
	<div
		role="status"
		class="alert {transfers.tone === 'warning' ? 'alert-warning' : 'alert-info'} alert-soft"
		data-tour="team.payments.transfers"
	>
		<i aria-hidden="true" class="ph-duotone ph-hand-coins text-2xl"></i>
		<div class="flex flex-col gap-1">
			<span>
				{m.paymentTransfersHint({
					amount: money(transfers.inTransitAmount),
					count: transfers.inTransitCount
				})}
			</span>
			{#if transfers.overdueCount > 0}
				<span class="font-semibold">
					{m.paymentTransfersHintOverdue({
						amount: money(transfers.overdueAmount),
						count: transfers.overdueCount,
						days: transfers.overdueAfterDays
					})}
				</span>
			{/if}
		</div>
		<a
			class="btn btn-sm btn-ghost"
			href={resolve(`dashboard/${conferenceId}/team/stats#payment-transfers`)}
		>
			<i aria-hidden="true" class="ph-duotone ph-chart-bar"></i>
			{m.statsOpen()}
		</a>
	</div>
{/if}
