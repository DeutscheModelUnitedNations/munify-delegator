<!--
	@component
	The post of a person's documents, below them in the documents section: the guardian sheet's scans
	with the upload. Where it is shows as a badge in the section's heading, the number it is filed
	under above the documents (`DocumentNumberRow`). Only where the documents go by post (`goesByPost`).
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import PostalScanList from '#lib/components/postal/PostalScanList.svelte';
	import UploadScanButton from '#lib/components/postal/UploadScanButton.svelte';
	import Row from '../ui/Row.svelte';
	import { CARD_COLUMNS } from '../ui/columns';

	interface Props {
		userId: string;
		conferenceId: string;
		conferenceParticipantId: string;
		scanCount: number;
	}

	let { userId, conferenceId, conferenceParticipantId, scanCount }: Props = $props();
</script>

<div
	class={[
		'flex flex-col gap-1',
		scanCount > 0 ? 'border-base-content/10 mt-3 border-t pt-3' : 'mt-2'
	]}
>
	{#if scanCount > 0}
		<div class={[CARD_COLUMNS, 'gap-y-1']}>
			<Row icon="scan" title={m.postalScansRow()}>
				{m.postalScansCount({ count: scanCount })}
				{#snippet actions()}
					<UploadScanButton {conferenceId} {userId} />
				{/snippet}
			</Row>
		</div>
		<PostalScanList {conferenceParticipantId} />
	{:else}
		<UploadScanButton {conferenceId} {userId} zone zoneTitle={m.postalScansEmpty()} />
	{/if}
</div>
