<!--
	@component
	What was read of one guardian's lines for one document of the guardian sheet; participant care
	settles it by hand (`MANUAL`).
-->
<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { errorToastMessage, markErrorShown } from '#lib/utils/toast';

	type ReadingValue = 'YES' | 'NO' | 'UNCLEAR';

	interface Props {
		sheetId: string;
		documentId: string;
		/** The document's title and the guardian's name, as the row is headed. */
		heading: string;
		guardianIndex: number;
		reading: { signed: string; placeDate: string; source: string } | undefined;
		canSettle: boolean;
	}

	let { sheetId, documentId, heading, guardianIndex, reading, canSettle }: Props = $props();

	const READINGS: { value: ReadingValue; label: () => string }[] = [
		{ value: 'YES', label: () => m.guardianReadingYes() },
		{ value: 'NO', label: () => m.guardianReadingNo() },
		{ value: 'UNCLEAR', label: () => m.guardianReadingUnclear() }
	];
	const asReading = (value: string | undefined): ReadingValue =>
		READINGS.find((candidate) => candidate.value === value)?.value ?? 'UNCLEAR';
	const PARTS = [
		{ part: 'signed', label: () => m.guardianReadingSigned() },
		{ part: 'placeDate', label: () => m.guardianReadingPlaceDate() }
	] as const;

	async function settle({ part, value }: { part: 'signed' | 'placeDate'; value: string }) {
		const current = {
			signed: asReading(reading?.signed),
			placeDate: asReading(reading?.placeDate)
		};
		try {
			await client.mutate.setGuardianReading({
				__args: { sheetId, documentId, guardianIndex, ...current, [part]: asReading(value) },
				signed: true
			});
		} catch (error) {
			markErrorShown(error);
			toast.error(errorToastMessage(error));
		}
	}
</script>

<tr>
	<th class="font-normal">
		{heading}
		{#if reading?.source === 'MANUAL'}
			<span class="text-base-content/60">({m.guardianReadingByHand()})</span>
		{/if}
	</th>
	{#each PARTS as { part, label } (part)}
		<td>
			<select
				class="select select-xs"
				aria-label={`${heading} · ${label()}`}
				disabled={!canSettle}
				value={asReading(reading?.[part])}
				onchange={(event) => void settle({ part, value: event.currentTarget.value })}
			>
				{#each READINGS as option (option.value)}
					<option value={option.value}>{option.label()}</option>
				{/each}
			</select>
		</td>
	{/each}
</tr>
