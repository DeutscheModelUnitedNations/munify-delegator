<!--
	@component
	A minor's current guardian sheet in the user card: who it names, its PDF (rendered on download), and what was read of
	each guardian's lines per document.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import GuardianSheetButton from '#lib/components/documents/GuardianSheetButton.svelte';
	import GuardianReadingRow from './GuardianReadingRow.svelte';

	interface Props {
		conferenceId: string;
		sheet: {
			id: string;
			guardianNames: string[];
			signatures: { signature: { documentId: string } }[];
			readings: {
				documentId: string;
				guardianIndex: number;
				signed: string;
				placeDate: string;
				source: string;
			}[];
		};
		titleOf: (documentId: string) => string;
		canSettle: boolean;
	}

	let { conferenceId, sheet, titleOf, canSettle }: Props = $props();

	const readingOf = ({
		documentId,
		guardianIndex
	}: {
		documentId: string;
		guardianIndex: number;
	}) =>
		sheet.readings.find(
			(candidate) =>
				candidate.documentId === documentId && candidate.guardianIndex === guardianIndex
		);
</script>

<div class="border-base-content/10 mt-3 flex flex-col gap-2 border-t pt-3">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<span class="font-medium">
			{m.userCardGuardianSheet()} · {sheet.guardianNames.join(', ')}
		</span>
		<GuardianSheetButton {conferenceId} sheetId={sheet.id} />
	</div>
	<table class="table-xs table">
		<thead>
			<tr>
				<th></th>
				<th>{m.guardianReadingSigned()}</th>
				<th>{m.guardianReadingPlaceDate()}</th>
			</tr>
		</thead>
		<tbody>
			{#each sheet.signatures as { signature: { documentId } } (documentId)}
				{#each sheet.guardianNames as name, guardianIndex (guardianIndex)}
					<GuardianReadingRow
						sheetId={sheet.id}
						{documentId}
						heading={`${titleOf(documentId)} · ${name}`}
						{guardianIndex}
						reading={readingOf({ documentId, guardianIndex })}
						{canSettle}
					/>
				{/each}
			{/each}
		</tbody>
	</table>
</div>
