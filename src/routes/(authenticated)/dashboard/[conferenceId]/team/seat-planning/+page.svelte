<script lang="ts">
	import { LIST_LIMITS } from '#lib/api/listLimits';
	import { untrack } from 'svelte';
	import { customRoleRow } from './customRoles';
	import { nonStateActorRow } from './nonStateActors';
	import Tab from '#lib/components/tabs/Tab.svelte';
	import Tabs from '#lib/components/tabs/Tabs.svelte';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import type { PageProps } from './$types';
	import { provideSeatPlanningParams } from './filters.svelte';
	import HintsSidebar from './HintsSidebar.svelte';
	import NonStateActorTable from './NonStateActorTable.svelte';
	import CustomRoleTable from './CustomRoleTable.svelte';
	import SeatMatrix from './SeatMatrix.svelte';
	import { createSeatPlanner } from './seatPlanner.svelte';
	import { createSizeLimitsStore } from './sizeLimits.svelte';

	let { params: routeParams }: PageProps = $props();

	// Read once: the team shell keys each page by its pathname, so this instance never changes
	// conference (a live read re-runs the queries of a page being torn down, #575).
	const conferenceId = untrack(() => routeParams.conferenceId);

	// before the first `await`: the matrix, its filters and the sidebar read it from the context
	const params = provideSeatPlanningParams();

	const [conference, committees, nonStateActorRoles, customRoleRows, assignments] = $derived(
		await Promise.all([
			client.subscribe.conference({
				__args: { id: conferenceId },
				state: true
			}),
			client.subscribe.committees({
				__args: {
					where: { conferenceId: { eq: conferenceId } },
					orderBy: { createdAt: 'asc' },
					limit: LIST_LIMITS.committees
				},
				id: true,
				name: true,
				abbreviation: true,
				numOfSeatsPerDelegation: true,
				regionalBaseline: true,
				regionalBaselineTargets: true,
				roles: {
					__args: { limit: LIST_LIMITS.committeeRoles },
					nation: { alpha2Code: true, alpha3Code: true }
				}
			}),
			client.subscribe.conferenceRoles({
				__args: {
					where: {
						conferenceId: { eq: conferenceId },
						kind: { eq: 'NON_STATE_ACTOR' }
					},
					orderBy: { createdAt: 'asc' }
				},
				id: true,
				name: true,
				abbreviation: true,
				description: true,
				icon: true,
				seatAmount: true
			}),
			client.subscribe.conferenceRoles({
				__args: {
					where: { conferenceId: { eq: conferenceId }, kind: { eq: 'CUSTOM' } },
					orderBy: { createdAt: 'asc' },
					limit: 400
				},
				id: true,
				name: true,
				description: true,
				icon: true,
				seatAmount: true,
				assignedSingleParticipants: { __args: { limit: LIST_LIMITS.roleHolders }, id: true }
			}),
			client.query.seatPlanningAssignments({
				__args: { conferenceId },
				committeeSeats: { committeeId: true, nationAlpha3Code: true, memberNames: true },
				roles: { roleId: true, nationAlpha3Code: true, memberCount: true }
			})
		])
	);

	const nonStateActors = $derived(nonStateActorRoles.map(nonStateActorRow));

	const customRoles = $derived(customRoleRows.map(customRoleRow));

	const planner = createSeatPlanner(() => ({ committees, nonStateActors, assignments }));

	const sizeLimits = $derived(createSizeLimitsStore(conferenceId));
	// the limits live in the browser storage, which the server cannot read
	$effect(() => sizeLimits.load());
</script>

<div class="flex w-full flex-col gap-4 py-4">
	{#if conference.state !== 'PRE'}
		<div role="alert" class="alert alert-warning">
			<i aria-hidden="true" class="ph-duotone ph-warning text-xl"></i>
			<div>
				<h3 class="font-bold">{m.seatPlanningLiveWarningTitle()}</h3>
				<p class="text-sm">{m.seatPlanningLiveWarning()}</p>
			</div>
		</div>
	{/if}

	<Tabs tourAnchor="team.seatPlanning.tabs">
		<Tab
			title={m.seatPlanningStatesTab()}
			icon="flag"
			active={params.tab !== 'nsa' && params.tab !== 'custom'}
			onclick={() => (params.tab = null)}
		/>
		<Tab
			title={m.nonStateActors()}
			icon="hand-pointing"
			active={params.tab === 'nsa'}
			onclick={() => (params.tab = 'nsa')}
		/>
		<Tab
			title={m.seatPlanningCustomRolesTab()}
			icon="newspaper"
			active={params.tab === 'custom'}
			onclick={() => (params.tab = 'custom')}
		/>
	</Tabs>

	<div class="flex flex-col gap-4 xl:flex-row">
		<!-- the compact matrix keeps its own width so the hints sit right next to it; the NSA list
		     needs the room for its inputs -->
		<div class="flex min-h-0 min-w-0 grow flex-col">
			{#if params.tab === 'nsa'}
				<NonStateActorTable {conferenceId} {planner} {nonStateActors} {sizeLimits} />
			{:else if params.tab === 'custom'}
				<CustomRoleTable {conferenceId} {customRoles} />
			{:else if committees.length === 0}
				<div class="alert alert-info">
					<i aria-hidden="true" class="ph-duotone ph-info"></i>
					{m.seatPlanningNoCommittees()}
				</div>
			{:else}
				<SeatMatrix {planner} {committees} {sizeLimits} />
			{/if}
		</div>
		<aside class="shrink-0 xl:w-96" data-tour="team.seatPlanning.hints">
			<HintsSidebar {planner} {committees} {nonStateActors} {sizeLimits} />
		</aside>
	</div>
</div>
