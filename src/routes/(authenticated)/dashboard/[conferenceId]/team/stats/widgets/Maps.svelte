<script lang="ts">
	import AreaMap from './AreaMap.svelte';
	import { mapAreas } from './mapAreas';
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { statsQueryFilter } from '../stats.svelte';
	import { createFullscreen } from './fullscreen.svelte';

	let { conferenceId }: { conferenceId: string } = $props();

	// The server groups by three-digit ZIP area and resolves each area's (or country's) centre.
	const stats = $derived(
		await client.query.getConferenceStatistics({
			__args: { conferenceId, filter: statsQueryFilter() },
			addresses: {
				country: true,
				zipPrefix: true,
				lat: true,
				lng: true,
				atCountryCentre: true,
				count: true
			}
		})
	);
	const areas = $derived(mapAreas(stats.addresses));
	let extruded = $state(false);
	let section = $state<HTMLElement>();
	const fullscreen = createFullscreen(() => section);
</script>

<section
	bind:this={section}
	class="card border border-base-300 bg-base-200 col-span-2 md:col-span-12 xl:col-span-12"
	class:rounded-none={fullscreen.active}
>
	<div class="card-body p-4" class:h-full={fullscreen.active}>
		<div class="flex flex-wrap items-center justify-between gap-2">
			<h2 class="card-title text-base font-semibold">
				<i aria-hidden="true" class="ph-duotone ph-map-trifold text-base-content/70"></i>
				{m.statsGeographicDistribution()}
			</h2>
			<div class="flex items-center gap-2">
				<div class="join" role="group" aria-label={m.statsMapView()}>
					<button
						type="button"
						class="btn btn-sm join-item"
						class:btn-primary={!extruded}
						aria-pressed={!extruded}
						onclick={() => (extruded = false)}
					>
						<i aria-hidden="true" class="ph-duotone ph-map-pin"></i>
						{m.statsMapClusters()}
					</button>
					<button
						type="button"
						class="btn btn-sm join-item"
						class:btn-primary={extruded}
						aria-pressed={extruded}
						onclick={() => (extruded = true)}
					>
						<i aria-hidden="true" class="ph-duotone ph-cube"></i>
						{m.statsMapColumns()}
					</button>
				</div>
				{#if fullscreen.supported}
					<button
						type="button"
						class="btn btn-sm btn-square"
						aria-label={fullscreen.active ? m.statsMapExitFullscreen() : m.statsMapFullscreen()}
						title={fullscreen.active ? m.statsMapExitFullscreen() : m.statsMapFullscreen()}
						onclick={() => fullscreen.toggle()}
					>
						<i
							aria-hidden="true"
							class="ph-duotone {fullscreen.active ? 'ph-corners-in' : 'ph-corners-out'}"
						></i>
					</button>
				{/if}
			</div>
		</div>
		<AreaMap {areas} {extruded} fullscreen={fullscreen.active} />
	</div>
</section>
