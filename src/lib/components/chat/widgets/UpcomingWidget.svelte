<!--
	@component
	The reader's next events, as on their dashboard (`UpcomingEntries`), or the one entry the team
	picked, and the way to the full calendar, where it can be subscribed to. Each reader sees their
	own track: the participant theirs, the team the conference's.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { client } from '#lib/api/rumbleClient/client';
	import { fetchCalendarDays } from '#lib/api/calendarDays';
	import { liveSnapshot } from '#lib/api/liveSnapshot';
	import { fetchMyParticipation } from '#lib/api/myConferenceParticipation';
	import { entriesForSeat, placeLine, seatOf } from '#lib/components/calendar/calendarNow';
	import UpcomingEntries from '#lib/components/calendar/UpcomingEntries.svelte';
	import { calendarDayText } from '#lib/helpers/calendarDay';
	import { formatClock } from '#lib/helpers/formatClock';
	import { m } from '#lib/paraglide/messages';
	import WidgetAction from './WidgetAction.svelte';
	import WidgetFindIt from './WidgetFindIt.svelte';
	import type { WidgetContext } from './widgetContext';

	let {
		conferenceId,
		live,
		calendarEntryId = null
	}: WidgetContext & { calendarEntryId?: string | null } = $props();

	const [conference, liveDays, participation] = $derived(
		await Promise.all([
			client.liveQuery.conference({ __args: { id: conferenceId }, timezone: true }),
			fetchCalendarDays(conferenceId),
			fetchMyParticipation(conferenceId)
		])
	);
	const snapshot = liveSnapshot<(typeof liveDays)[number]>();
	const days = $derived(snapshot(liveDays));
	const entries = $derived(entriesForSeat({ days, seat: seatOf(participation) }));
	const picked = $derived(
		calendarEntryId
			? (days.flatMap((day) => day.entries).find((entry) => entry.id === calendarEntryId) ?? null)
			: null
	);
</script>

{#if calendarEntryId}
	{#if picked}
		<div
			class="bg-base-200 rounded-box flex flex-col gap-0.5 px-3 py-2"
			data-testid="chat-widget-entry"
		>
			<span class="flex items-center gap-2 font-semibold">
				{#if picked.icon}<i aria-hidden="true" class="ph-duotone ph-{picked.icon}"></i>{/if}
				{picked.name}
			</span>
			<span class="text-base-content/80 text-sm tabular-nums">
				{calendarDayText(picked.startTime)}, {formatClock({ time: picked.startTime })} – {formatClock(
					{
						time: picked.endTime
					}
				)}
			</span>
			{#if placeLine(picked)}
				<span class="text-base-content/70 text-sm">
					<i aria-hidden="true" class="ph-duotone ph-map-pin"></i>
					{placeLine(picked)}
				</span>
			{/if}
		</div>
	{:else}
		<p class="text-base-content/70 text-sm">{m.chatWidgetEntryGone()}</p>
	{/if}
{:else}
	<UpcomingEntries {days} {entries} timezone={conference.timezone}>
		{#snippet frame(content)}
			<div class="flex flex-col gap-2">{@render content()}</div>
		{/snippet}
		{#snippet empty()}
			<p class="text-base-content/70 text-sm">{m.chatWidgetNoUpcoming()}</p>
		{/snippet}
	</UpcomingEntries>
{/if}
<WidgetFindIt path={m.chatWidgetPathCalendar()} />
<div class="flex flex-wrap gap-2">
	<WidgetAction
		{live}
		primary
		icon="calendar-dots"
		label={m.calendarFullSchedule()}
		href={resolve(`dashboard/${conferenceId}/calendar`)}
	/>
</div>
