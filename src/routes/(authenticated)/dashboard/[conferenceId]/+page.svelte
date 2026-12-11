<script lang="ts">
	import { untrack } from 'svelte';
	import { getOptionalCurrentUser } from '#lib/state/currentUser.svelte.js';
	import { ofAgeAtConference } from '#lib/helpers/ageChecker';
	import { fetchMyParticipation } from '#lib/api/myConferenceParticipation';
	import NoConferenceIndicator from '#lib/components/NoConferenceIndicator.svelte';
	import ParticipationStages from './stages/ParticipationStages.svelte';
	import SignInHint from '#lib/components/dashboard/SignInHint.svelte';
	import { m } from '#lib/paraglide/messages';
	import PublicQuickLinks from './sections/PublicQuickLinks.svelte';
	import ParticipantQuickLinks from './sections/ParticipantQuickLinks.svelte';
	import DashboardConferenceOverview from './sections/DashboardConferenceOverview.svelte';
	import type { PageProps } from './$types';
	import { client } from '#lib/api/rumbleClient/client';
	import AgeNotice from '#lib/components/registration/AgeNotice.svelte';
	import type { AgeRole } from '#lib/helpers/plausibilityRules';
	import { translateTeamRole } from '#lib/utils/enumTranslations';
	import ConferenceSeo from './ConferenceSeo.svelte';

	let { params }: PageProps = $props();

	// Read once: the conference shell keys each page by its pathname, so switching conferences
	// mounts a new page. Read live, this one re-ran its queries for the next conference while it
	// was being torn down, and its widgets read results that were not there (#575).
	const conferenceId = untrack(() => params.conferenceId);

	// Only who the caller is here, and whether the conference exists; every section below fetches
	// what it shows itself.
	const [currentUser, participation, existing] = $derived(
		await Promise.all([
			getOptionalCurrentUser(),
			fetchMyParticipation(conferenceId),
			client.liveQuery.conferences({
				__args: { where: { id: { eq: conferenceId } } },
				id: true
			})
		])
	);
	const isOfAgeAtConference = $derived(
		ofAgeAtConference({
			startConference: participation?.conference?.startConference,
			dateOfBirth: participation?.user?.birthday
		})
	);
	let conference = $derived(participation?.conference);
	let delegationMember = $derived(participation?.delegationMember);
	let singleParticipant = $derived(participation?.singleParticipant);
	let supervisor = $derived(participation?.supervisor);
	let teamMember = $derived(participation?.teamMember);
	let status = $derived(participation?.participantStatus ?? null);
	const teamRoles = $derived(teamMember ? [translateTeamRole(teamMember.role)] : []);

	// Registered people hear about an age outside the range until the conference is over.
	const ageRole: AgeRole | undefined = $derived(
		conference?.state === 'POST'
			? undefined
			: supervisor
				? 'supervisor'
				: delegationMember || singleParticipant
					? 'participant'
					: undefined
	);

	// A participant's application not sent yet cannot be sent with an age outside the range.
	const applicationPending = $derived(
		ageRole === 'participant' &&
			!(delegationMember?.delegation.applied ?? singleParticipant?.applied ?? true)
	);

	const hasAssignedRole = $derived(
		!!singleParticipant?.assignedRole || !!delegationMember?.delegation.assignedRole
	);
</script>

<ConferenceSeo {conferenceId} />

<div class="flex w-full flex-col items-center">
	{#if existing.length === 0}
		<NoConferenceIndicator />
	{:else if !currentUser}
		<!-- A visitor who is not signed in sees the conference and what taking part would take -->
		<div class="flex w-full flex-col gap-10">
			<DashboardConferenceOverview {conferenceId} hasAssignedRole={false}>
				{#snippet afterHeader()}
					<PublicQuickLinks {conferenceId} />
				{/snippet}
			</DashboardConferenceOverview>
			<SignInHint title={m.signInHintTitle()} text={m.signInToSeeYourParticipation()} />
		</div>
	{:else}
		<div class="flex w-full flex-col gap-10">
			{#if conference}
				<DashboardConferenceOverview
					{conferenceId}
					userId={currentUser.sub}
					{hasAssignedRole}
					{teamRoles}
				>
					{#snippet afterHeader()}
						<ParticipantQuickLinks
							{conferenceId}
							{conference}
							{singleParticipant}
							{delegationMember}
							supervisorId={supervisor?.id}
							user={currentUser}
							{status}
							ofAge={isOfAgeAtConference}
						/>
					{/snippet}
				</DashboardConferenceOverview>
				<!-- Spaced like the page around it; the dashboard's tour points at it as a whole -->
				<div class="flex flex-col gap-10" data-tour="dashboard.stages">
					{#if ageRole}
						<AgeNotice
							{conferenceId}
							role={ageRole}
							entered
							blocksApplication={applicationPending}
						/>
					{/if}
					<ParticipationStages
						{conferenceId}
						{conference}
						{singleParticipant}
						{delegationMember}
						supervisorId={supervisor?.id}
						isTeamMember={!!teamMember}
						user={currentUser}
						{status}
						ofAge={isOfAgeAtConference}
					/>
				</div>
			{:else}
				<NoConferenceIndicator />
			{/if}
		</div>
	{/if}
</div>
