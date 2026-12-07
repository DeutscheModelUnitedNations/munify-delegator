<!--
	@component
	One guardian of a minor's document, inside the document's row: what was read of their signature
	and of their place and date on the guardian sheet. Participant care settles it by hand
	(`MANUAL`).
-->
<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { errorToastMessage, markErrorShown } from '#lib/utils/toast';
	import StateMenu from '../ui/StateMenu.svelte';
	import ToneIcon from '../ui/ToneIcon.svelte';
	import { asGuardianReading, guardianReadingOptions } from './documentRowOptions';

	interface Props {
		sheetId: string;
		documentId: string;
		/** The document's title, for the menus' names */
		documentTitle: string;
		name: string;
		guardianIndex: number;
		reading: { signed: string; placeDate: string; source: string } | undefined;
		canSettle: boolean;
	}

	let { sheetId, documentId, documentTitle, name, guardianIndex, reading, canSettle }: Props =
		$props();

	const options = $derived(guardianReadingOptions());
	const PARTS = [
		{ part: 'signed', label: () => m.guardianReadingSigned() },
		{ part: 'placeDate', label: () => m.guardianReadingPlaceDate() }
	] as const;

	let pending = $state(false);

	/** Both lines are written together; one not read yet goes in as unclear. */
	async function settle({ part, value }: { part: 'signed' | 'placeDate'; value: string }) {
		const chosen = asGuardianReading(value);
		if (!chosen) return;
		pending = true;
		try {
			await client.mutate.setGuardianReading({
				__args: {
					sheetId,
					documentId,
					guardianIndex,
					signed: asGuardianReading(reading?.signed) ?? 'UNCLEAR',
					placeDate: asGuardianReading(reading?.placeDate) ?? 'UNCLEAR',
					[part]: chosen
				},
				signed: true
			});
		} catch (error) {
			markErrorShown(error);
			toast.error(errorToastMessage(error));
		} finally {
			pending = false;
		}
	}
</script>

<div
	class="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm sm:col-span-3 sm:grid sm:grid-cols-subgrid"
>
	<span class="flex min-w-0 items-center gap-2">
		<ToneIcon icon="user" small />
		<span>
			{name}
			{#if reading?.source === 'MANUAL'}
				<span class="text-base-content/60">({m.guardianReadingByHand()})</span>
			{/if}
		</span>
	</span>
	{#each PARTS as { part, label } (part)}
		<span class="flex items-center gap-2">
			<span class="text-base-content/60 text-xs">{label()}</span>
			<StateMenu
				name={`${documentTitle} · ${name} · ${label()}`}
				active={asGuardianReading(reading?.[part]) ?? 'NONE'}
				{options}
				disabled={!canSettle || pending}
				onSelect={(value) => void settle({ part, value })}
			/>
		</span>
	{/each}
</div>
