<!--
	@component
	Where the conference takes place: its location, a way into the maps app and its website.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import WidgetAction from './WidgetAction.svelte';
	import type { WidgetContext } from './widgetContext';

	let { conferenceId, live }: WidgetContext = $props();

	const conference = $derived(
		await client.liveQuery.conference({
			__args: { id: conferenceId },
			title: true,
			location: true,
			website: true
		})
	);
	const mapsUrl = $derived(
		conference.location
			? `https://www.openstreetmap.org/search?query=${encodeURIComponent(conference.location)}`
			: null
	);
</script>

<p class="flex items-start gap-2 text-sm">
	<i aria-hidden="true" class="ph-duotone ph-map-pin text-primary mt-0.5 text-lg"></i>
	<span>
		<span class="block font-semibold">{conference.title}</span>
		{conference.location ?? m.chatWidgetVenueUnknown()}
	</span>
</p>
<div class="flex flex-wrap gap-2">
	{#if mapsUrl}
		<WidgetAction {live} primary icon="map-trifold" label={m.chatWidgetOpenMap()} href={mapsUrl} />
	{/if}
	{#if conference.website}
		<WidgetAction {live} icon="globe" label={m.chatWidgetWebsite()} href={conference.website} />
	{/if}
	<WidgetAction
		{live}
		icon="house"
		label={m.chatWidgetToOverview()}
		href={resolve(`dashboard/${conferenceId}`)}
	/>
</div>
