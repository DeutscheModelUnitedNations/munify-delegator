<script lang="ts">
	import { webAddressOf } from '#lib/schemata/webAddress';
	import { m } from '#lib/paraglide/messages';
	import CalendarPlaceMap from './CalendarPlaceMap.svelte';
	import type { CalendarPlace } from './calendarTypes';

	interface Props {
		place?: CalendarPlace | null;
		room?: string | null;
	}

	let { place = null, room = null }: Props = $props();

	let locationLabel = $derived([place?.name, room].filter(Boolean).join(' · '));
</script>

{#snippet placeNotes(current: CalendarPlace)}
	{#if current.info}
		<div class="alert alert-warning text-sm">
			<i aria-hidden="true" class="ph-duotone ph-warning"></i>
			<span>{current.info}</span>
		</div>
	{/if}

	{#if current.directions}
		<div class="alert alert-soft text-base-content">
			<i aria-hidden="true" class="ph-duotone ph-bus"></i>
			<div>
				<div class="font-semibold">{m.calendarPlaceDirections()}</div>
				<p class="whitespace-pre-wrap text-sm">
					{current.directions}
				</p>
			</div>
		</div>
	{/if}
{/snippet}

{#snippet placeLinks(current: CalendarPlace)}
	{@const website = webAddressOf(current.websiteUrl)}
	{#if website || current.sitePlanFile}
		<div class="flex flex-wrap gap-2">
			{#if website}
				<a
					href={website}
					target="_blank"
					rel="external noopener noreferrer"
					class="btn btn-outline btn-sm gap-1.5"
				>
					<i aria-hidden="true" class="ph-duotone ph-globe"></i>
					{m.calendarPlaceWebsite()}
				</a>
			{/if}
			{#if current.sitePlanFile}
				<a
					href={current.sitePlanFile.url}
					rel="external"
					download="{current.name} - {m.calendarPlaceSitePlan()}.pdf"
					class="btn btn-outline btn-sm gap-1.5"
				>
					<i aria-hidden="true" class="ph-duotone ph-map-trifold"></i>
					{m.calendarPlaceSitePlanDownload()}
				</a>
			{/if}
		</div>
	{/if}
{/snippet}

{#if place || room}
	<div class="alert alert-soft text-base-content">
		<i aria-hidden="true" class="ph-duotone ph-map-pin"></i>
		<div class="min-w-0 flex-1">
			<div class="font-semibold">{locationLabel}</div>
			{#if place?.address}
				<div class="text-xs opacity-70">{place.address}</div>
			{/if}
		</div>
	</div>
{/if}

{#if place}
	{@render placeNotes(place)}
	{@render placeLinks(place)}
	{#if place.latitude != null && place.longitude != null}
		<CalendarPlaceMap name={place.name} lat={place.latitude} lng={place.longitude} />
	{/if}
{/if}
