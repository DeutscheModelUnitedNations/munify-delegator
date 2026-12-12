<!--
	@component
	The side navigation of participants and supervisors: the conference's overview, then the
	dashboard's quick links as menu entries (`#lib/data/participantNav`), then the manual and the
	tour. The entries follow the quick links' rules live: a locked one shows locked, a "!" stays.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import type { MyConferenceParticipation } from '#lib/api/myConferenceParticipation';
	import NavMenu from '#lib/components/navMenu/NavMenu.svelte';
	import NavMenuButton from '#lib/components/navMenu/NavMenuButton.svelte';
	import NavMenuDetails from '#lib/components/navMenu/NavMenuDetails.svelte';
	import type { DashboardLink, DashboardLinkContext, UserType } from '#lib/data/dashboardLinks';
	import {
		participantNavContext,
		participantNavPhase,
		participantNavSections,
		type ParticipantNavGroup
	} from '#lib/data/participantNav';
	import getSimplifiedPostalStatus from '#lib/helpers/getSimplifiedPostalStatus';
	import { ofAgeAtConference } from '#lib/helpers/ageChecker';
	import { owesOwnFormalities } from '#lib/helpers/owesOwnFormalities';
	import { splitRole } from '#lib/helpers/conferenceRole';
	import { getCurrentUser } from '#lib/state/currentUser.svelte.js';
	import { helpForRoute, takeTour } from '#lib/docs/help';
	import ParticipantMessagesNavButton from './ParticipantMessagesNavButton.svelte';

	let props: {
		conferenceId: string;
		participation: MyConferenceParticipation;
		userType: UserType;
	} = $props();

	// Read once: the conference shell mounts a new menu for every conference (`{#key conferenceId}`).
	// Read live, switching to a conference one is on the team of handed this menu the shell's next
	// `participation` (undefined) before it was torn down: its deriveds re-ran against it, threw
	// inside Svelte's flush and left the page dead. `participation` stays a live result, so its
	// fields still follow changes.
	const conferenceId = untrack(() => props.conferenceId);
	const participation = untrack(() => props.participation);
	const userType = untrack(() => props.userType);

	// Ids first, so the queries below are keyed by primitives
	const delegationId = $derived(participation.delegationMember?.delegation.id);
	const supervisorId = $derived(participation.supervisor?.id);

	const [user, conference, delegation, supervisor] = $derived(
		await Promise.all([
			getCurrentUser(),
			client.liveQuery.conference({
				__args: { id: conferenceId },
				state: true,
				startConference: true,
				assignmentReleased: true,
				unlockPayments: true,
				unlockPostals: true,
				linkToPreparationGuide: true,
				guidePublished: true,
				isOpenPaperSubmission: true,
				showCalendar: true,
				linkToPaperInbox: true
			}),
			delegationId
				? client.liveQuery.delegation({
						__args: { id: delegationId },
						members: { assignedCommittee: { id: true } }
					})
				: undefined,
			supervisorId
				? client.liveQuery.conferenceSupervisor({
						__args: { id: supervisorId },
						plansOwnAttendenceAtConference: true,
						supervisedDelegationMembers: { delegation: { assignedRole: { id: true } } },
						supervisedSingleParticipants: { assignedRole: { id: true } }
					})
				: undefined
		])
	);

	const member = $derived(participation.delegationMember);
	const delegationRole = $derived(splitRole(member?.delegation.assignedRole));
	// a supervisor prepares with the first student who holds a role
	const seated = $derived(
		supervisor
			? supervisor.supervisedDelegationMembers.some((x) => x.delegation.assignedRole) ||
					supervisor.supervisedSingleParticipants.some((x) => x.assignedRole)
			: !!participation.singleParticipant?.assignedRole || !!member?.delegation.assignedRole
	);
	const phase = $derived(
		participantNavPhase({
			conferenceState: conference.state,
			assignmentReleased: conference.assignmentReleased,
			seated
		})
	);

	const status = $derived(participation.participantStatus);
	const quickLinkContext = $derived<DashboardLinkContext>({
		conferenceId,
		userType,
		conferenceState: conference.state,
		unlockPayments: conference.unlockPayments,
		unlockPostals: conference.unlockPostals,
		linkToPreparationGuide: conference.linkToPreparationGuide,
		guideOpen: conference.guidePublished && conference.assignmentReleased,
		isOpenPaperSubmission: conference.isOpenPaperSubmission,
		showCalendar: conference.showCalendar,
		linkToPaperInbox: conference.linkToPaperInbox,
		paymentStatus: status?.paymentStatus,
		postalRegistrationStatus: getSimplifiedPostalStatus({
			participantStatus: status,
			ofAge: ofAgeAtConference({
				startConference: conference.startConference,
				dateOfBirth: participation.user?.birthday
			})
		}),
		user,
		isHeadDelegate: member?.isHeadDelegate,
		hasNationAssigned: !!delegationRole.nation,
		membersLackCommittees: delegation?.members.some((x) => !x.assignedCommittee) ?? false,
		owesOwnFormalities: supervisor ? owesOwnFormalities(supervisor) : undefined
	});

	// The entries' targets come from the same context they were chosen with
	const ctx = $derived(participantNavContext({ phase, ctx: quickLinkContext }));
	const sections = $derived(participantNavSections({ phase, ctx }));

	const groupTitle: Record<ParticipantNavGroup, () => string> = {
		todo: () => m.participantNavTodo(),
		conference: () => m.participantNavConference()
	};
	const groupIcon: Record<ParticipantNavGroup, string> = {
		todo: 'ph-list-checks',
		conference: 'ph-flag-banner'
	};

	// Marked here rather than by the button, so the server's render marks it too. Pages with pages
	// below them (a paper, a guide page) keep their entry marked there.
	const pathname = $derived(page.url.pathname);
	const onOverview = $derived(pathname.endsWith(`/dashboard/${conferenceId}`));
	const WITH_SUBPAGES = ['paperHub', 'preparation'];
	const isOpen = ({ link, href }: { link: DashboardLink; href: string }) =>
		pathname.endsWith(href) || (WITH_SUBPAGES.includes(link.id) && pathname.includes(`${href}/`));

	// The manual's page about the page on screen, or the manual's start
	const help = $derived(helpForRoute(page.route.id));
	const tour = $derived(help.tour);
</script>

{#snippet entry(link: DashboardLink)}
	{@const href = link.getHref(ctx)}
	{#if typeof href === 'object'}
		<li class="w-full" title={link.getTitle()}>
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- a page outside the app -->
			<a href={href.externalUrl} target="_blank" rel="external noopener noreferrer">
				<i aria-hidden="true" class="ph-duotone ph-{link.icon} w-5 text-center"></i>
				<span class="flex-1 truncate">{link.getTitle()}</span>
				<i class="ph-duotone ph-arrow-up-right text-base-content/50 text-xs" aria-hidden="true"></i>
			</a>
		</li>
	{:else if link.id === 'messages'}
		<!-- The unread count is fetched on its own, so the menu does not wait for it, and a failed
		fetch costs only the dot: an error leaving here would take the page with it. -->
		{#snippet plain()}
			<NavMenuButton
				{href}
				icon="ph-{link.icon}"
				title={link.getTitle()}
				active={isOpen({ link, href })}
			/>
		{/snippet}
		<svelte:boundary pending={plain} failed={plain}>
			<ParticipantMessagesNavButton {conferenceId} active={isOpen({ link, href })} />
		</svelte:boundary>
	{:else}
		<NavMenuButton
			{href}
			icon="ph-{link.icon}"
			title={link.getTitle()}
			disabled={link.isDisabled(ctx)}
			warning={link.getBadge?.(ctx) !== undefined}
			active={isOpen({ link, href })}
		/>
	{/if}
{/snippet}

<NavMenu>
	<NavMenuButton
		href={resolve(`dashboard/${conferenceId}`)}
		icon="ph-squares-four"
		title={m.overview()}
		active={onOverview}
	/>
	{#each sections as section (section.group)}
		<NavMenuDetails title={groupTitle[section.group]()} icon={groupIcon[section.group]}>
			{#each section.links as link (link.id)}
				{@render entry(link)}
			{/each}
		</NavMenuDetails>
	{/each}
	<li class="menu-title p-0"><div class="divider my-1"></div></li>
	<li>
		<!-- eslint-disable svelte/no-navigation-without-resolve -- helpForRoute resolves the manual's path, then adds the locale prefix and the section -->
		<a
			href={help.manualHref}
			target="_blank"
			rel="noopener noreferrer"
			data-testid="participant-manual-link"
		>
			<i aria-hidden="true" class="ph-duotone ph-book w-5 text-center"></i>
			<span class="flex-1">{help.specific ? m.helpManualForPage() : m.helpManual()}</span>
			<i class="ph-duotone ph-arrow-up-right text-base-content/50 text-xs" aria-hidden="true"></i>
		</a>
		<!-- eslint-enable svelte/no-navigation-without-resolve -->
	</li>
	{#if tour}
		<li>
			<button
				type="button"
				onclick={() => takeTour(tour)}
				data-testid="participant-tour-button"
				data-close-drawer
			>
				<i aria-hidden="true" class="ph-duotone ph-signpost w-5 text-center"></i>
				<span class="flex-1 text-left">{m.tourStart()}</span>
			</button>
		</li>
	{/if}
</NavMenu>
