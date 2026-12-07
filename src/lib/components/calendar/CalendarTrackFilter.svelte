<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import type { CalendarTrack } from './calendarTypes';

	/**
	 * Which track the calendar shows, as tabs like the days beside it: the same level, no box of its
	 * own. A track's description is its tooltip.
	 */
	interface Props {
		tracks: CalendarTrack[];
		/** The shown track, `null` for all of them. */
		filterTrackId: string | null;
		onSelect: (trackId: string | null) => void;
	}

	let { tracks, filterTrackId, onSelect }: Props = $props();
</script>

{#snippet filterTab(trackId: string | null, label: string, description?: string | null)}
	<button
		type="button"
		class={['tab', filterTrackId === trackId && 'tab-active']}
		aria-pressed={filterTrackId === trackId}
		title={description ?? undefined}
		onclick={() => onSelect(trackId)}
	>
		{label}
	</button>
{/snippet}

<div class="tabs tabs-border" role="group" aria-label={m.calendarTrack()}>
	{@render filterTab(null, m.calendarAllTracks())}
	{#each tracks as track (track.id)}
		{@render filterTab(track.id, track.name, track.description)}
	{/each}
</div>
