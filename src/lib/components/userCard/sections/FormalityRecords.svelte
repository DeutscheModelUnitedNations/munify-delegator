<!--
	@component
	What is on record of the person's formalities, across the whole width of the formalities tab, one tab
	at a time and always open: the scanned pages with the upload, and the scans of them at the
	conference (with a confirmed place only).
-->
<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import Tabs from '#lib/components/tabs/Tabs.svelte';
	import Tab from '#lib/components/tabs/Tab.svelte';
	import PostalScanList from '#lib/components/postal/PostalScanList.svelte';
	import UploadScanButton from '#lib/components/postal/UploadScanButton.svelte';
	import AttendanceLog from '../AttendanceLog.svelte';
	import Empty from '../ui/Empty.svelte';

	interface Props {
		userId: string;
		conferenceId: string;
		conferenceParticipantId: string;
		/** A confirmed place at the conference, which the attendance goes with */
		access: boolean;
	}

	let { userId, conferenceId, conferenceParticipantId, access }: Props = $props();

	type RecordTab = 'scans' | 'attendance';
	let chosen = $state<RecordTab>('scans');
	const shown = $derived(chosen === 'attendance' && !access ? 'scans' : chosen);

	const scanCount = $derived(
		(
			await client.liveQuery.postalScans({
				__args: { where: { conferenceParticipantId: { eq: conferenceParticipantId } } },
				fields: true
			})
		).length
	);
</script>

<Tabs>
	<Tab
		title={m.postalScansRow()}
		icon="scan"
		active={shown === 'scans'}
		onclick={() => (chosen = 'scans')}
	/>
	{#if access}
		<Tab
			title={m.attendanceLog()}
			icon="clipboard-text"
			active={shown === 'attendance'}
			onclick={() => (chosen = 'attendance')}
		/>
	{/if}
</Tabs>

<div role="tabpanel" class="min-w-0">
	{#if shown === 'scans'}
		<div class="mb-3 flex flex-wrap items-center justify-between gap-2">
			{#if scanCount > 0}
				<span class="text-base-content/60 text-sm">{m.postalScansCount({ count: scanCount })}</span>
			{:else}
				<Empty icon="scan" text={m.postalScansEmpty()} />
			{/if}
			<UploadScanButton {conferenceId} {userId} />
		</div>
		{#if scanCount > 0}
			<PostalScanList {conferenceParticipantId} />
		{/if}
	{:else}
		<AttendanceLog {userId} {conferenceId} />
	{/if}
</div>
