<script lang="ts">
	import { untrack } from 'svelte';
	import ParticipantViewLink from '../ParticipantViewLink.svelte';
	import { m } from '#lib/paraglide/messages';
	import Tabs from '#lib/components/tabs/Tabs.svelte';
	import Tab from '#lib/components/tabs/Tab.svelte';
	import CalendarEditor from './CalendarEditor.svelte';
	import DaysTracksTab from './DaysTracksTab.svelte';
	import PlacesTab from './PlacesTab.svelte';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();
	const conferenceId = untrack(() => params.conferenceId);

	// Tab state; each tab fetches what it shows
	let activeTab = $state<'calendar' | 'days' | 'places'>('calendar');
</script>

<div class="flex flex-col gap-6 py-4 sm:px-4">
	<div class="flex flex-wrap items-center gap-2">
		<div class="min-w-0 flex-1">
			<Tabs tourAnchor="team.calendar.tabs" class="">
				<Tab
					title={m.calendar()}
					active={activeTab === 'calendar'}
					onclick={() => (activeTab = 'calendar')}
				/>
				<Tab
					title={m.calendarDaysAndTracks()}
					active={activeTab === 'days'}
					onclick={() => (activeTab = 'days')}
				/>
				<Tab
					title={m.calendarPlaces()}
					active={activeTab === 'places'}
					onclick={() => (activeTab = 'places')}
				/>
			</Tabs>
		</div>
		<ParticipantViewLink {conferenceId} of="calendar" />
	</div>

	{#if activeTab === 'calendar'}
		<CalendarEditor {conferenceId} onOpenDays={() => (activeTab = 'days')} />
	{:else if activeTab === 'days'}
		<DaysTracksTab {conferenceId} />
	{:else}
		<PlacesTab {conferenceId} />
	{/if}
</div>
