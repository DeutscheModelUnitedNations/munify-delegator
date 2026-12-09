<!--
	@component
	A student's guardian sheet in their supervisor's matrix: where it is, and its download.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import ToneIcon from '#lib/components/userCard/ui/ToneIcon.svelte';
	import GuardianSheetButton from '#lib/components/documents/GuardianSheetButton.svelte';
	import { sheetLook } from './sheetLook';
	import { sheetIdOf, type StudentProgressRow } from './studentProgress';

	interface Props {
		row: StudentProgressRow;
		conferenceId: string;
	}

	let { row, conferenceId }: Props = $props();

	const look = $derived(
		sheetLook({ sheet: row.sheet, onDay: (date) => date.toLocaleDateString(getLocale()) })
	);
	const sheetId = $derived(sheetIdOf(row));
</script>

<div class="flex flex-col items-start gap-1">
	<span class="flex items-center gap-1.5 text-sm whitespace-nowrap">
		<ToneIcon icon={look.icon} tone={look.tone} small />
		{look.label}
	</span>
	{#if sheetId}
		<GuardianSheetButton
			{conferenceId}
			{sheetId}
			freezes={row.sheet.state === 'READY'}
			freezeText={m.studentDocumentsFreezeText()}
		/>
	{/if}
</div>
