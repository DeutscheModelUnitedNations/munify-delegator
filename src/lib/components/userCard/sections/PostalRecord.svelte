<!--
	@component
	The post of a person's documents, below them in the documents section: where the guardian sheet
	is, the number it is filed under, and its scans with the upload. Only where the documents go by
	post (`goesByPost`).
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import PostalScanList from '#lib/components/postal/PostalScanList.svelte';
	import UploadScanButton from '#lib/components/postal/UploadScanButton.svelte';
	import PostalShipmentBadge from '#lib/components/postal/PostalShipmentBadge.svelte';
	import type { postalShipmentOf } from '#lib/helpers/postalShipment';
	import Row from '../ui/Row.svelte';
	import { CARD_COLUMNS } from '../ui/columns';
	import DocumentNumberRow from './DocumentNumberRow.svelte';

	interface Props {
		userId: string;
		conferenceId: string;
		conferenceParticipantId: string;
		shipment: ReturnType<typeof postalShipmentOf>;
		sentAt: Date | null | undefined;
		arrivedAt: Date | null | undefined;
		documentNumber: number | undefined;
		scanCount: number;
		onSaveNumber: (number?: number) => Promise<void>;
	}

	let {
		userId,
		conferenceId,
		conferenceParticipantId,
		shipment,
		sentAt,
		arrivedAt,
		documentNumber,
		scanCount,
		onSaveNumber
	}: Props = $props();
</script>

<div class="border-base-content/10 mt-3 flex flex-col gap-1 border-t pt-3">
	<div class={[CARD_COLUMNS, 'gap-y-1']}>
		<Row icon="truck" title={m.postalShipment()}>
			<span title={m.postalShipmentHint()}>
				<PostalShipmentBadge {shipment} {sentAt} {arrivedAt} />
			</span>
		</Row>
		<DocumentNumberRow assignedDocumentNumber={documentNumber} onSave={onSaveNumber} />
		<Row icon="scan" title={m.postalScansRow()}>
			{scanCount > 0 ? m.postalScansCount({ count: scanCount }) : m.postalScansEmpty()}
			{#snippet actions()}
				<UploadScanButton {conferenceId} {userId} />
			{/snippet}
		</Row>
	</div>
	{#if scanCount > 0}
		<PostalScanList {conferenceParticipantId} />
	{/if}
</div>
