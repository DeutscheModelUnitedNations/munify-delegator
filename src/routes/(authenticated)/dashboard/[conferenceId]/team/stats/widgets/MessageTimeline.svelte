<script lang="ts">
	import { getLocale } from '#lib/paraglide/runtime';
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import EChartsBase from '#lib/components/charts/echarts/EChartsBase.svelte';
	import { messageHeatmapOptions, messageTimelineOptions } from './messageCharts';

	let { conferenceId }: { conferenceId: string } = $props();

	const stats = $derived(
		await client.query.getConferenceStatistics({
			__args: { conferenceId },
			messages: {
				timeline: { date: true, team: true, direct: true, groups: true },
				hours: { weekday: true, hour: true, messages: true }
			}
		})
	);
	const timeline = $derived(stats.messages.timeline);
	const hours = $derived(stats.messages.hours);

	// the days are UTC midnights
	const formatDate = (date: Date) =>
		date.toLocaleDateString(getLocale(), { month: 'short', day: 'numeric', timeZone: 'UTC' });

	// Monday 2026-12-07 to Sunday 2026-12-13, named in the reader's language
	const weekdays = $derived(
		Array.from({ length: 7 }, (_, index) =>
			new Date(Date.UTC(2026, 11, 7 + index)).toLocaleDateString(getLocale(), {
				weekday: 'short',
				timeZone: 'UTC'
			})
		)
	);

	const timelineOptions = $derived(
		messageTimelineOptions({
			days: timeline.map((day) => ({
				label: formatDate(day.date),
				team: day.team,
				direct: day.direct,
				groups: day.groups
			})),
			labels: {
				team: m.statsMessagesToTeam(),
				direct: m.statsMessagesDirect(),
				groups: m.statsMessagesGroups()
			}
		})
	);
	const heatmapOptions = $derived(
		messageHeatmapOptions({
			hours: hours.map((slot) => ({
				weekday: slot.weekday,
				hour: slot.hour,
				messages: slot.messages
			})),
			weekdays,
			seriesName: m.statsMessages()
		})
	);
</script>

<section class="card border border-base-300 bg-base-200 col-span-2 md:col-span-12 xl:col-span-7">
	<div class="card-body p-4">
		<h2 class="card-title text-base font-semibold">
			<i aria-hidden="true" class="ph-duotone ph-chart-bar text-base-content/70"></i>
			{m.statsMessagesTimeline()}
		</h2>
		<p class="text-xs text-base-content/60">{m.statsMessagesTimelineDescription()}</p>
		{#if timeline.length === 0}
			<p class="text-sm text-base-content/60">{m.statsMessagesNone()}</p>
		{:else}
			<EChartsBase options={timelineOptions} height="300px" notMerge={true} />
		{/if}
	</div>
</section>

<section class="card border border-base-300 bg-base-200 col-span-2 md:col-span-12 xl:col-span-5">
	<div class="card-body p-4">
		<h2 class="card-title text-base font-semibold">
			<i aria-hidden="true" class="ph-duotone ph-clock-countdown text-base-content/70"></i>
			{m.statsMessagesHeatmap()}
		</h2>
		<p class="text-xs text-base-content/60">{m.statsMessagesHeatmapDescription()}</p>
		{#if hours.length === 0}
			<p class="text-sm text-base-content/60">{m.statsMessagesNone()}</p>
		{:else}
			<EChartsBase options={heatmapOptions} height="300px" notMerge={true} />
		{/if}
	</div>
</section>
