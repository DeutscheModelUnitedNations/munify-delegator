<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { POSTAL_LOST_VIEW_ID } from '#lib/dataGrid/tables/presetViews';
	import { shipmentsHintOf } from '#lib/helpers/onItsWayHints';

	/**
	 * What the mailbox should bring: documents said to be in the post, and those that should have come
	 * by now, with the way to the statistics and to the people. Nothing while nothing is on its way.
	 */
	let { conferenceId }: { conferenceId: string } = $props();

	const stats = $derived(
		await client.query.getConferenceStatistics({
			__args: { conferenceId },
			postalShipments: { inTransit: true, possiblyLost: true, lostAfterDays: true }
		})
	);
	const shipments = $derived(shipmentsHintOf(stats?.postalShipments));
</script>

{#if shipments}
	<div
		role="status"
		class="alert {shipments.tone === 'warning' ? 'alert-warning' : 'alert-info'} alert-soft"
		data-tour="team.postal-registration.shipments"
	>
		<i aria-hidden="true" class="ph-duotone ph-truck text-2xl"></i>
		<div class="flex flex-col gap-1">
			<span>{m.postalShipmentsHint({ count: shipments.inTransit })}</span>
			{#if shipments.possiblyLost > 0}
				<span class="font-semibold">
					{m.postalShipmentsHintLost({
						count: shipments.possiblyLost,
						days: shipments.lostAfterDays
					})}
				</span>
			{/if}
		</div>
		<div class="flex flex-wrap gap-2">
			{#if shipments.possiblyLost > 0}
				<a
					class="btn btn-sm"
					href={resolve(`dashboard/${conferenceId}/team/participants?view=${POSTAL_LOST_VIEW_ID}`)}
				>
					<i aria-hidden="true" class="ph-duotone ph-users"></i>
					{m.postalShowPossiblyLost({ count: shipments.possiblyLost })}
				</a>
			{/if}
			<a
				class="btn btn-sm btn-ghost"
				href={resolve(`dashboard/${conferenceId}/team/stats#postal-shipments`)}
			>
				<i aria-hidden="true" class="ph-duotone ph-chart-bar"></i>
				{m.statsOpen()}
			</a>
		</div>
	</div>
{/if}
