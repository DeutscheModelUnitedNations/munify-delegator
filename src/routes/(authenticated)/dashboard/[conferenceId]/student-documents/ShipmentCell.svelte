<!--
	@component
	Where a student's guardian sheet is in the post, who said it was sent, and taking that back.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import PostalShipmentBadge from '#lib/components/postal/PostalShipmentBadge.svelte';
	import { printable, undoable, type Actor, type StudentProgressRow } from './studentProgress';

	interface Props {
		row: StudentProgressRow;
		busy: boolean;
		onUndo: () => void;
	}

	let { row, busy, onUndo }: Props = $props();

	const sentByLabel: Record<Actor, () => string> = {
		YOU: m.studentDocumentsSentByYou,
		STUDENT: m.studentDocumentsSentByStudent,
		OTHER: m.studentDocumentsSentByOther
	};
	const shown = $derived(printable(row) || row.shipment !== 'NOT_SENT');
	const sentBy = $derived(row.shipment === 'ARRIVED' ? undefined : row.sentBy);
</script>

{#if shown}
	<div class="flex flex-col items-start gap-1">
		<PostalShipmentBadge shipment={row.shipment} sentAt={row.sentAt} arrivedAt={row.arrivedAt} />
		{#if sentBy}
			<span class="text-base-content/70 text-xs">{sentByLabel[sentBy]()}</span>
		{/if}
		{#if undoable(row)}
			<button type="button" class="btn btn-ghost btn-xs" disabled={busy} onclick={onUndo}>
				<i aria-hidden="true" class="ph-duotone ph-arrow-u-up-left"></i>
				{m.postalSentUndo()}
			</button>
		{/if}
	</div>
{:else}
	<span class="text-base-content/50" aria-hidden="true">–</span>
{/if}
