<script lang="ts">
	import Modal from '#lib/components/Modal.svelte';
	import { m } from '#lib/paraglide/messages';
	import { onMount } from 'svelte';
	import FinalSupervisor from './Flow/FinalSupervisor.svelte';
	import FinalSupervisorAnswerWait from './Flow/FinalSupervisorAnswerWait.svelte';
	import ParticipantOrSupervisor from './Flow/ParticipantOrSupervisor.svelte';
	import SupervisorUsersAlreadyRegistered from './Flow/SupervisorUsersAlreadyRegistered.svelte';
	import Role from './Flow/Role.svelte';

	import QuestionFlowState from './flowEnum';
	import FinalIndividual from './Flow/FinalIndividual.svelte';
	import DelegateHavePartners from './Flow/DelegateHavePartners.svelte';
	import FinalIndividualDelegate from './Flow/FinalIndividualDelegate.svelte';
	import PartnersCreatedDelegation from './Flow/PartnersCreatedDelegation.svelte';
	import FinalCreateDelegation from './Flow/FinalCreateDelegation.svelte';
	import FinalJoinDelegation from './Flow/FinalJoinDelegation.svelte';

	interface Props {
		conferenceId: string;
		onClose: () => void;
	}

	let { onClose, conferenceId }: Props = $props();

	const isActive = (q: QuestionFlowState) => {
		return components.includes(q);
	};

	const add = (q: QuestionFlowState) => components.push(q);

	let components = $state<QuestionFlowState[]>([]);

	onMount(() => {
		components.push(QuestionFlowState.Q_PARTICIPANT_OR_SUPERVISOR);
	});
</script>

<Modal open title={m.registrationAssistantTitle()} onclose={onClose}>
	<!-- As tall as the screen allows from the start, so the box does not grow with every message -->
	<div class="flex min-h-[60vh] flex-col gap-4">
		{#if isActive(QuestionFlowState.Q_PARTICIPANT_OR_SUPERVISOR)}
			<ParticipantOrSupervisor advance={add}></ParticipantOrSupervisor>
		{/if}
		{#if isActive(QuestionFlowState.Q_SUPERVISOR_USERS_ALREADY_REGISTERED)}
			<SupervisorUsersAlreadyRegistered advance={add}></SupervisorUsersAlreadyRegistered>
		{/if}
		{#if isActive(QuestionFlowState.FINAL_SUPERVISOR_ANSWER_WAIT)}
			<FinalSupervisorAnswerWait></FinalSupervisorAnswerWait>
		{/if}
		{#if isActive(QuestionFlowState.FINAL_SUPERVISOR)}
			<FinalSupervisor {conferenceId}></FinalSupervisor>
		{/if}
		{#if isActive(QuestionFlowState.Q_ROLE)}
			<Role advance={add}></Role>
		{/if}
		{#if isActive(QuestionFlowState.FINAL_INDIVIDUAL)}
			<FinalIndividual {conferenceId}></FinalIndividual>
		{/if}
		{#if isActive(QuestionFlowState.Q_DELEGATE_HAVE_PARTNERS)}
			<DelegateHavePartners advance={add}></DelegateHavePartners>
		{/if}
		{#if isActive(QuestionFlowState.FINAL_INDIVIDUAL_DELEGATE)}
			<FinalIndividualDelegate {conferenceId}></FinalIndividualDelegate>
		{/if}
		{#if isActive(QuestionFlowState.Q_PARTNERS_CREATED_DELEGATION)}
			<PartnersCreatedDelegation advance={add}></PartnersCreatedDelegation>
		{/if}
		{#if isActive(QuestionFlowState.FINAL_CREATE_DELEGATION)}
			<FinalCreateDelegation {conferenceId}></FinalCreateDelegation>
		{/if}
		{#if isActive(QuestionFlowState.FINAL_JOIN_DELEGATION)}
			<FinalJoinDelegation {conferenceId}></FinalJoinDelegation>
		{/if}
	</div>
	{#snippet action()}
		<button class="btn" type="button" onclick={onClose}>{m.close()}</button>
	{/snippet}
</Modal>
