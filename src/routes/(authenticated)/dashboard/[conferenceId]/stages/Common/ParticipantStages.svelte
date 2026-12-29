<script lang="ts">
	import type { ComponentProps, Snippet } from 'svelte';
	import type { MyConferenceParticipation } from '#lib/api/myConferenceParticipation';
	import type { ConferenceState } from '#lib/data/dashboardLinks';
	import ApplicationRejected from '#lib/components/ApplicationRejected.svelte';
	import AssignmentPending from '#lib/components/AssignmentPending.svelte';
	import ChunkLoadError from '#lib/components/ChunkLoadError.svelte';
	import ConferenceStatusWidget from '../../ConferenceStatusWidget.svelte';
	import type Certificate from './Certificate.svelte';
	import SelectionPendingStage from './SelectionPendingStage.svelte';
	import ChaseCard from './ChaseCard.svelte';

	/**
	 * What a delegation member or single participant sees in each phase of the conference: their
	 * registration while it is open; whether they take part in the selection once the deadline has
	 * passed; a wait until the team releases the assignment; once they have a role, their
	 * preparation and finally their certificate; and the rejection if they were not given one.
	 */
	interface Props {
		conferenceId: string;
		conferenceState: ConferenceState;
		userId: string;
		/** Whether the team has released the assignment; until then nobody is accepted or rejected. */
		assignmentReleased: boolean;
		/** Whether the application deadline has passed and the team is selecting. */
		selectionInProgress: boolean;
		/** The application the selection screen reports on. */
		application: Omit<ComponentProps<typeof SelectionPendingStage>, 'conferenceId' | 'userId'>;
		/** Whether the participant was given a role. */
		accepted: boolean;
		status: MyConferenceParticipation['participantStatus'] | null;
		ofAge: boolean;
		/** The role the certificate names. */
		certificateRole: Pick<
			ComponentProps<typeof Certificate>,
			'country' | 'nonStateActor' | 'assignedCommittee' | 'customConferenceRole'
		>;
		registration: Snippet;
		preparation: Snippet;
	}

	let {
		conferenceId,
		conferenceState,
		userId,
		assignmentReleased,
		selectionInProgress,
		application,
		accepted,
		status,
		ofAge,
		certificateRole,
		registration,
		preparation
	}: Props = $props();

	let isPreparing = $derived(conferenceState === 'PREPARATION' || conferenceState === 'ACTIVE');
	// The waiting list only takes entries during the preparation (`waitingListOpen`).
	let waitingListOpen = $derived(conferenceState === 'PREPARATION');
</script>

{#if selectionInProgress}
	<SelectionPendingStage {conferenceId} {userId} {...application} />
{:else if conferenceState === 'PARTICIPANT_REGISTRATION'}
	{@render registration()}
{:else if !assignmentReleased && !application.applied && waitingListOpen}
	<!-- An application never sent waits for no assignment: the waiting list takes them already. -->
	<SelectionPendingStage {conferenceId} {userId} {...application} />
{:else if !assignmentReleased}
	<AssignmentPending />
{:else if !accepted}
	<ApplicationRejected
		conferenceIdForWaitingListLink={waitingListOpen ? conferenceId : undefined}
		applicationSent={application.applied}
	/>
{:else if isPreparing}
	<ConferenceStatusWidget {conferenceId} {status} ofAgeAtConference={ofAge} surveyUserId={userId} />
	<ChaseCard {conferenceId} {userId} />
	{@render preparation()}
{:else if conferenceState === 'POST'}
	{#await import('./Certificate.svelte') then { default: LazyCertificate }}
		<LazyCertificate {conferenceId} {userId} didAttend={!!status?.didAttend} {...certificateRole} />
	{:catch error}
		<ChunkLoadError {error} />
	{/await}
{/if}
