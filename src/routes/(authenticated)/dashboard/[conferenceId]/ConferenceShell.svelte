<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import PageBoundary from '#lib/components/navigation/PageBoundary.svelte';
	import { DASHBOARD_SKELETON } from '#lib/components/navigation/skeletonShapes';
	import { boundaryKey } from '#lib/helpers/boundaryKey';
	import SideNavigationDrawer from '#lib/components/SideNavigationDrawer.svelte';
	import CommandPalette from '#lib/components/commandPalette/CommandPalette.svelte';
	import SearchHistoryWatcher from '#lib/components/commandPalette/SearchHistoryWatcher.svelte';
	import { fetchTeamAccess } from '#lib/api/teamAccess';
	import {
		canManageParticipants,
		hasAnyRole,
		isOnTeam,
		NO_TEAM_ACCESS
	} from '#lib/helpers/teamAccess';
	import { rememberTeamConference } from '#lib/state/lastTeamConference.svelte.js';
	import { getOptionalCurrentUser } from '#lib/state/currentUser.svelte.js';
	import { PARTICIPANT_CARE_ROLES } from '#lib/helpers/teamRoles';
	import { groupedTeamRoutes, teamRelativePath, teamSkeletonForPath } from '#lib/data/teamRoutes';
	import ConferenceNavMenu from './ConferenceNavMenu.svelte';
	import ParticipantNavMenu from './ParticipantNavMenu.svelte';
	import { fetchMyParticipation } from '#lib/api/myConferenceParticipation';
	import { fetchCanOpenPaperHub } from './paperhub/myPaperHubRoles';

	/**
	 * The frame of every page of one conference. Its team gets one side navigation for the whole
	 * conference: the overview (the conference's dashboard) first, then `#lib/data/teamRoutes`
	 * filtered by what the caller may open, so a page is in the menu exactly when the route guard
	 * lets them in. Participants and supervisors get theirs (`ParticipantNavMenu`): the overview and
	 * the dashboard's quick links. Visitors get the pages alone, each with its own way back.
	 */
	let { children, conferenceId }: { children: Snippet; conferenceId: string } = $props();

	// Every navigation gets a fresh boundary, so the next page's skeleton shows right away. The
	// assignment keeps its tabs and draft status across its pages, the guide its tabs, tree and
	// sidebar draft, the statistics their topic tabs and filter, the paper hub its back link, and
	// they show the skeleton below that themselves, so their pages share one key here.
	//
	// Declared before the first `await`, so the boundary and the page in it depend on none: the
	// template waits only for what follows an `await`. While a full page load hydrates, a part that
	// waits is hydrated once its data is there - and a link clicked before that has already
	// switched the page, so the next page would be hydrated against the server's HTML of the old
	// one and fail. Nothing the page renders may therefore come from below.
	const pathname = $derived(page.url.pathname);
	const pageKey = $derived(
		boundaryKey({ pathname, frames: ['team/assignment', 'team/guide', 'team/stats', 'paperhub'] })
	);
	const relativePath = $derived(teamRelativePath({ pathname, conferenceId }));
	const skeleton = $derived(
		relativePath === '' ? DASHBOARD_SKELETON : teamSkeletonForPath(relativePath)
	);

	// Seeded once: who is signed in does not change while the page is open, and a visitor (who may
	// look at a conference's dashboard) has no team to ask about.
	const signedIn = (await getOptionalCurrentUser()) !== null;
	const access = $derived(signedIn ? await fetchTeamAccess(conferenceId) : NO_TEAM_ACCESS);
	const onTeam = $derived(isOnTeam(access));
	// A snapshot of a boolean: the menu does not need to follow a role change live
	const canSeePaperHub = $derived(onTeam ? await fetchCanOpenPaperHub(conferenceId) : false);
	const sections = $derived(groupedTeamRoutes({ ...access, canSeePaperHub }));
	const hasCarePages = $derived(hasAnyRole({ access, roles: PARTICIPANT_CARE_ROLES }));

	// Whoever has a part here, in whatever state, gets the participants' menu. One part per person
	// and conference, so a team member never has one.
	const participation = $derived(
		signedIn && !onTeam ? await fetchMyParticipation(conferenceId) : undefined
	);
	const participantType = $derived(
		participation?.delegationMember
			? 'delegation'
			: participation?.singleParticipant
				? 'singleParticipant'
				: participation?.supervisor
					? 'supervisor'
					: undefined
	);
	const withMenu = $derived(onTeam || (!!participation && !!participantType));

	// The home page offers the way back here
	$effect(() => {
		if (onTeam) rememberTeamConference(conferenceId);
	});
</script>

<!-- `group/conference` + `data-conference-menu`: pages that bring their own way back to the
overview (`BackToDashboard`) hide it beside the menu, by CSS, since they must not wait for `onTeam` -->
<div class="group/conference flex min-w-0 grow basis-0 overflow-x-clip">
	{#if onTeam}
		<div class="contents" data-conference-menu>
			<SideNavigationDrawer>
				<ConferenceNavMenu {conferenceId} {sections} reports={canManageParticipants(access)} />
			</SideNavigationDrawer>
		</div>
	{:else if participation && participantType}
		<!-- One menu per conference: it reads its props once (see `ParticipantNavMenu`) -->
		{#key conferenceId}
			<div class="contents" data-conference-menu>
				<SideNavigationDrawer>
					<ParticipantNavMenu {conferenceId} {participation} userType={participantType} />
				</SideNavigationDrawer>
			</div>
		{/key}
	{/if}

	<div class={['flex h-full min-w-0 grow flex-col', withMenu && 'sm:px-3']}>
		<PageBoundary key={pageKey} {skeleton}>
			{@render children()}
		</PageBoundary>
	</div>
</div>

{#if hasCarePages}
	<CommandPalette {conferenceId} {access} />
	<SearchHistoryWatcher {conferenceId} />
{/if}
