<script lang="ts">
	import { resolve } from '$app/paths';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import BadgeGeneratorLinks from '#lib/components/BadgeGeneratorLinks.svelte';
	import { letterRange } from '../check-in/nametagSheets';
	import IncompleteBadges from './IncompleteBadges.svelte';
	import { checkInTableBadges, incompleteBadges } from './badgeData';

	interface Props {
		conferenceId: string;
		/** Leaves people whose registration still lacks something to a file of their own */
		separateIncomplete: boolean;
	}

	let { conferenceId, separateIncomplete }: Props = $props();

	// the bins of the saved count, as the check-in page and the table signs show them
	const [conference, bins] = $derived(
		await Promise.all([
			client.liveQuery.conference({ __args: { id: conferenceId }, nametagBinCount: true }),
			client.liveQuery.nametagBins({
				__args: { conferenceId },
				index: true,
				fromLetter: true,
				toLetter: true,
				participants: true
			})
		])
	);
	const binCount = $derived(conference.nametagBinCount);
	const tables = $derived(bins.filter((bin) => bin.participants > 0));

	const stamp = new Date().toISOString().slice(0, 10);

	const selection = $derived(separateIncomplete ? 'complete' : 'all');
	// told apart on disk: a file without the incomplete ones is another file
	const suffix = $derived(separateIncomplete ? `_complete_${stamp}` : `_${stamp}`);
</script>

<p class="text-base-content/60 col-span-full text-sm">
	<i aria-hidden="true" class="ph-duotone ph-info"></i>
	{m.badgeTablesHint()}
	<a
		class="link"
		href={resolve('/(authenticated)/dashboard/[conferenceId]/team/check-in', { conferenceId })}
	>
		{m.badgeTablesSplitLink()}
	</a>
</p>
{#if separateIncomplete && tables.length > 0}
	<IncompleteBadges
		badges={() => incompleteBadges({ conferenceId, section: 'tables' })}
		filename="tables_incomplete_badges_{stamp}"
	/>
{/if}
{#each tables as bin (bin.index)}
	{@const range = letterRange(bin)}
	<BadgeGeneratorLinks
		variant="tile"
		badges={() => checkInTableBadges({ conferenceId, binCount, index: bin.index, selection })}
		filename="table_{bin.index + 1}_{range?.replaceAll(' ', '') ?? 'others'}_badges{suffix}"
		label="{m.nametagBinTable()} {bin.index + 1} · {range ?? m.nametagBinOthers()}"
	/>
{:else}
	<p class="text-base-content/60 col-span-full text-sm">{m.badgeTablesEmpty()}</p>
{/each}
