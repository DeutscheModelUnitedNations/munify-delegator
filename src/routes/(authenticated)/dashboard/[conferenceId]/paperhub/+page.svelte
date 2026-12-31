<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { fetchMyPaperHubRoles } from './myPaperHubRoles';
	import { fetchMyParticipation } from '#lib/api/myConferenceParticipation';
	import PaperHubOverview from './PaperHubOverview.svelte';
	import SupervisorPaperHubView from './SupervisorPaperHubView.svelte';
	import GlobalPapersView from './GlobalPapersView.svelte';
	import ParticipantPaperView from './ParticipantPaperView.svelte';
	import { queryParameters } from 'sveltekit-search-params';
	import {
		effectivePaperHubView,
		isPaperHubView,
		paperHubAccess,
		showPaperHubViewToggle,
		type PaperHubView
	} from './paperHubViews';
	import type { PageProps } from './$types';

	let { params: routeParams }: PageProps = $props();
	// A string, not `routeParams.conferenceId` in the queries: every navigation, one that only changes the
	// query included, brings a fresh `params`, and live queries created anew then can loop Svelte
	// forever (sveltejs/svelte#19265), which froze the tab.
	const conferenceId = $derived(routeParams.conferenceId);

	const [participation, myRoles] = $derived(
		await Promise.all([fetchMyParticipation(conferenceId), fetchMyPaperHubRoles(conferenceId)])
	);

	let access = $derived(paperHubAccess({ participation, roles: myRoles }));
	let isTeamMember = $derived(access.isTeamMember);
	let isSupervisor = $derived(access.isSupervisor);
	let isParticipant = $derived(access.isParticipant);
	let isPaperAuthor = $derived(access.isPaperAuthor);

	// View toggle state persisted in URL search params
	const params = queryParameters({ view: true });
	let viewToggle = $derived<PaperHubView>(
		isPaperHubView(params.view) ? params.view : 'participant'
	);

	// Effective view based on user roles
	let currentView = $derived(effectivePaperHubView({ access, requested: viewToggle }));

	// Single participants only see the global view; everyone else gets tabs for their views
	let showViewToggle = $derived(showPaperHubViewToggle(access));

	// The tabs, in order, and whether this user can see each view
	let viewTabs = $derived([
		{ view: 'participant', available: isPaperAuthor, icon: 'ph-file-text', label: m.myPapers },
		{
			view: 'supervisor',
			available: isSupervisor,
			icon: 'ph-chalkboard-teacher',
			label: m.supervisorView
		},
		{ view: 'team', available: isTeamMember, icon: 'ph-users', label: m.teamView },
		{ view: 'global', available: isParticipant, icon: 'ph-globe', label: m.conferencePapers }
	] satisfies { view: PaperHubView; available: boolean; icon: string; label: () => string }[]);

	let isNSA = $derived(
		participation?.delegationMember?.delegation?.assignedRole?.kind === 'NON_STATE_ACTOR'
	);
</script>

<div class="flex flex-col gap-4 w-full py-4 sm:p-6">
	<h1 class="sr-only">{m.paperHub()}</h1>
	<div class="flex flex-col gap-2">
		{#if showViewToggle}
			<div
				role="tablist"
				class="tabs tabs-border mt-2 max-sm:flex-nowrap max-sm:overflow-x-auto"
				data-tour="paperhub.tabs"
			>
				{#each viewTabs.filter((tab) => tab.available) as tab (tab.view)}
					<button
						role="tab"
						class="tab shrink-0 whitespace-nowrap"
						class:tab-active={currentView === tab.view}
						aria-selected={currentView === tab.view}
						onclick={() => (params.view = tab.view)}
					>
						<i aria-hidden="true" class="ph-duotone {tab.icon} mr-1"></i>
						{tab.label()}
					</button>
				{/each}
			</div>
		{/if}
	</div>

	{#if currentView === 'team' && isTeamMember}
		<PaperHubOverview {conferenceId} />
	{:else if currentView === 'supervisor' && isSupervisor}
		<SupervisorPaperHubView {conferenceId} />
	{:else if currentView === 'global' && isParticipant}
		<GlobalPapersView {conferenceId} />
	{:else if isPaperAuthor}
		<ParticipantPaperView {conferenceId} {isNSA} />
	{/if}
</div>
