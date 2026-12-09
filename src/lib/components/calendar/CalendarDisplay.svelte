<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { CalendarDay as Day, CalendarEntry as Entry } from './calendarTypes';
	import CalendarTrackFilter from './CalendarTrackFilter.svelte';
	import CalendarDayView from './CalendarDayView.svelte';
	import CalendarEntryDrawer from './CalendarEntryDrawer.svelte';
	import { entryTrackSummary, openingTrackOf, shownTrackOf, todayIndex } from './calendarDisplay';

	interface Props {
		days: Day[];
		/** Shown at the start of the row the day and track selection is in */
		heading?: Snippet;
		timezone?: string;
		/** Tracks to preselect: on each day, the first of them the day has */
		ownTrackIds?: readonly string[];
		onEditEntry?: (entryId: string) => void;
		onEditPlace?: (placeId: string) => void;
	}

	let {
		days,
		timezone = 'UTC',
		heading,
		ownTrackIds = [],
		onEditEntry,
		onEditPlace
	}: Props = $props();

	// Only the day and track shown first depend on these props, so reading them once is intended.
	// The day and the track are chosen independently: switching days keeps the chosen track.
	// svelte-ignore state_referenced_locally
	let selectedDayIndex = $state(todayIndex({ days, timezone }));
	// svelte-ignore state_referenced_locally
	let chosenTrackId = $state<string | null>(openingTrackOf({ days, ownTrackIds }));

	let selectedDay = $derived(days[selectedDayIndex]);
	let selectedDayTracks = $derived(selectedDay?.tracks ?? []);
	/** The chosen track where the day has it (`shownTrackOf`) */
	const filterTrackId = $derived(
		shownTrackOf({ day: selectedDay, chosen: chosenTrackId, ownTrackIds })
	);

	// Drawer state
	let drawerOpen = $state(false);
	let selectedEntry = $state<Entry | null>(null);
	let selectedDayForDrawer = $state<Day | null>(null);

	let selectedTrack = $derived(
		entryTrackSummary({ day: selectedDayForDrawer, entry: selectedEntry })
	);

	function handleEntryClick({ entry, day }: { entry: Entry; day: Day }) {
		selectedEntry = entry;
		selectedDayForDrawer = day;
		drawerOpen = true;
	}

	function selectDay(index: number) {
		selectedDayIndex = index;
	}
</script>

{#snippet dayTabs()}
	<div role="tablist" class="tabs tabs-border">
		{#each days as day, i (day.id)}
			<button
				role="tab"
				class="tab {i === selectedDayIndex ? 'tab-active' : ''}"
				aria-selected={i === selectedDayIndex}
				onclick={() => selectDay(i)}
			>
				{day.name}
			</button>
		{/each}
	</div>
{/snippet}

{#if days.length > 0}
	<!-- A heading, when given, and the selection (the days, then the tracks) share one row, wrapping
	onto further rows when there is no room. -->
	<div class="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
		{@render heading?.()}
		<!-- the days on the left, the tracks on the right -->
		<div class="flex grow flex-wrap items-center justify-between gap-x-6 gap-y-2">
			{#if days.length > 1}
				{@render dayTabs()}
			{/if}

			{#if selectedDayTracks.length > 1}
				<CalendarTrackFilter
					tracks={selectedDayTracks}
					{filterTrackId}
					onSelect={(trackId) => (chosenTrackId = trackId)}
				/>
			{/if}
		</div>
	</div>

	{#if selectedDay}
		<CalendarDayView
			dayName={selectedDay.name}
			date={selectedDay.date}
			tracks={selectedDay.tracks}
			entries={selectedDay.entries}
			{filterTrackId}
			{timezone}
			onEntryClick={(entry) => handleEntryClick({ entry, day: selectedDay })}
		/>
	{/if}

	<CalendarEntryDrawer
		bind:open={drawerOpen}
		entry={selectedEntry}
		track={selectedTrack}
		dayName={selectedDayForDrawer?.name}
		dayDate={selectedDayForDrawer?.date}
		{onEditEntry}
		{onEditPlace}
	/>
{/if}
