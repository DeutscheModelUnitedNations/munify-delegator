<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import formatNames from '#lib/helpers/formatNames';
	import PostalShipmentBadge from '#lib/components/postal/PostalShipmentBadge.svelte';
	import type { StudentShipmentRow } from './studentShipments';

	/** One student in their supervisor's list: picked to be sent, or the report taken back. */
	interface Props {
		row: StudentShipmentRow;
		picked: boolean;
		busy: boolean;
		onPick: (picked: boolean) => void;
		onUndo: () => void;
	}

	let { row, picked, busy, onPick, onUndo }: Props = $props();

	const name = $derived(
		formatNames({ givenName: row.givenName ?? undefined, familyName: row.familyName ?? undefined })
	);
	const onItsWay = $derived(row.shipment === 'IN_TRANSIT' || row.shipment === 'POSSIBLY_LOST');
</script>

<tr>
	<td>
		{#if row.shipment === 'NOT_SENT'}
			<input
				type="checkbox"
				class="checkbox checkbox-sm"
				aria-label={name}
				checked={picked}
				onchange={(event) => onPick(event.currentTarget.checked)}
			/>
		{/if}
	</td>
	<td>{name}</td>
	<td>
		<PostalShipmentBadge shipment={row.shipment} sentAt={row.sentAt} arrivedAt={row.arrivedAt} />
	</td>
	<td>
		{#if onItsWay}
			<button type="button" class="btn btn-ghost btn-sm" disabled={busy} onclick={onUndo}>
				<i aria-hidden="true" class="ph-duotone ph-arrow-u-up-left"></i>
				<span class="sr-only md:not-sr-only">{m.postalSentUndo()}</span>
			</button>
		{/if}
	</td>
</tr>
