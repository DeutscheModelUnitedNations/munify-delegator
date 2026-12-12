<script lang="ts">
	import type { MyConferenceParticipation } from '#lib/api/myConferenceParticipation';
	import { splitRole } from '#lib/helpers/conferenceRole';
	import type { CurrentUser } from '#lib/state/currentUser.svelte.js';
	import ParticipantStages from '../Common/ParticipantStages.svelte';
	import DelegationPreparationStage from './DelegationPreparationStage.svelte';
	import DelegationRegistrationStage from './DelegationRegistrationStage.svelte';

	/** A delegation member's dashboard through the phases of the conference. */
	interface Props {
		conferenceId: string;
		conference: NonNullable<MyConferenceParticipation['conference']>;
		/**
		 * Never null while the dashboard shows this, but a live update that ends the membership (left,
		 * delegation deleted) reaches the deriveds here once more before the dashboard moves on (#817).
		 */
		delegationMember: MyConferenceParticipation['delegationMember'];
		user: CurrentUser;
		status: MyConferenceParticipation['participantStatus'] | null;
		ofAge: boolean;
		/** Whether the application deadline has passed and the team is selecting. */
		selectionInProgress: boolean;
	}

	let {
		conferenceId,
		conference,
		delegationMember,
		user,
		status,
		ofAge,
		selectionInProgress
	}: Props = $props();

	const delegationMemberId = $derived(delegationMember?.id);
	const delegation = $derived(delegationMember?.delegation);
	const delegationRole = $derived(splitRole(delegation?.assignedRole));
</script>

{#if delegationMember && delegationMemberId && delegation}
	<ParticipantStages
		{conferenceId}
		conferenceState={conference.state}
		userId={user.sub}
		assignmentReleased={conference.assignmentReleased}
		{selectionInProgress}
		application={{
			participantType: 'delegation',
			applied: delegation.applied,
			supportId: delegation.id
		}}
		accepted={!!delegation.assignedRole}
		{status}
		{ofAge}
		certificateRole={{
			country: delegationRole.nation,
			nonStateActor: delegationRole.nonStateActor,
			assignedCommittee: delegationMember.assignedCommittee
		}}
	>
		{#snippet registration()}
			<DelegationRegistrationStage {conferenceId} {delegationMemberId} />
		{/snippet}
		{#snippet preparation()}
			<DelegationPreparationStage {conferenceId} {delegationMember} />
		{/snippet}
	</ParticipantStages>
{/if}
