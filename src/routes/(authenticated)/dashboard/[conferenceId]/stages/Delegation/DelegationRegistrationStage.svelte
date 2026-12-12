<script lang="ts">
	import { logger } from '#lib/logger';
	import { confirmDialog } from '#lib/state/dialogs.svelte.js';
	import { resolve } from '$app/paths';
	import { goto } from '$app/navigation';
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { genericPromiseToastMessages } from '#lib/utils/toast';
	import DashboardSection from '#lib/components/dashboard/DashboardSection.svelte';
	import type { ApplicationTexts } from '../../applicationForm';
	import ApplicationQuestionnaire from '../Common/ApplicationQuestionnaire.svelte';
	import MySchool from '../Common/MySchool.svelte';
	import ApplicationProgress from '../Common/ApplicationProgress.svelte';
	import RegistrationDangerZone from '../Common/RegistrationDangerZone.svelte';
	import SupervisorTable from '../Common/SupervisorTable.svelte';
	import DelegationPreferencesSection from './DelegationPreferencesSection.svelte';
	import DelegationRegistrationMembers from './DelegationRegistrationMembers.svelte';
	import { delegationRegistrationProgress } from './delegationRegistrationProgress';

	interface Props {
		conferenceId: string;
		delegationMemberId: string;
	}

	let { conferenceId, delegationMemberId }: Props = $props();

	const delegationMember = $derived(
		await client.liveQuery.delegationMember({
			__args: { id: delegationMemberId },
			id: true,
			isHeadDelegate: true,
			delegation: {
				id: true,
				experience: true,
				motivation: true,
				applied: true,
				members: { id: true },
				appliedForRoles: { id: true },
				applicationBlockers: {
					userId: true,
					ageIssue: true,
					invalidFields: true,
					user: { givenName: true, familyName: true }
				}
			}
		})
	);

	// The membership answers null for a moment when the member leaves or the delegation is deleted,
	// while this stage is still on screen until the dashboard moves on (#817, #818).
	const delegation = $derived(delegationMember?.delegation);
	let userIsHeadDelegate = $derived(delegationMember?.isHeadDelegate ?? false);
	// A primitive, so the child components' queries keyed by it only run again when it changes,
	// not on every live update of the membership.
	const delegationId = $derived(delegation?.id);
	const applied = $derived(delegation?.applied ?? false);
	const blockers = $derived(delegation?.applicationBlockers ?? []);
	const progress = $derived(delegationRegistrationProgress(delegation));

	// Creating the delegation is done by being here; the button completing the application is the
	// last step, so neither is listed.
	let steps = $derived([
		{
			task: m.todoInvitePeople(),
			done: progress.membersComplete,
			hint: m.todoInvitePeopleHelp(),
			href: '#application-members'
		},
		{
			task: m.todoEnterDelegationPreferences(),
			done: progress.preferencesComplete,
			hint: m.todoEnterDelegationPreferencesHelp(),
			href: '#application-preferences'
		},
		{
			task: m.todoAnswerQuestionnaire(),
			done: progress.textsComplete,
			hint: m.todoAnswerQuestionnaireHelp(),
			href: '#application-texts'
		},
		{
			task: m.todoResolveApplicationBlockers(),
			done: progress.blockersResolved,
			hint: m.todoResolveApplicationBlockersHelp(),
			href: '#application-blockers'
		}
	]);

	const leaveDelegation = async () => {
		if (!delegationMember?.delegation) {
			logger.error('Error: Delegation Data not found');
			return;
		}

		if (!(await confirmDialog({ text: m.leaveDelegationConfirmation(), danger: true }))) return;

		const promise = Promise.resolve(
			client.mutate.deleteDelegationMember({ __args: { id: delegationMember.id } })
		);

		toast.promise(promise, genericPromiseToastMessages);
		await promise;
		goto(resolve('dashboard'));
	};

	const deleteDelegation = async () => {
		if (!delegationId) {
			logger.error('Error: Delegation Data not found');
			return;
		}

		if (!(await confirmDialog({ text: m.deleteDelegationConfirmation(), danger: true }))) return;

		const promise = Promise.resolve(
			client.mutate.deleteDelegation({ __args: { id: delegationId } })
		);

		toast.promise(promise, genericPromiseToastMessages);
		await promise;
		goto(resolve('dashboard'));
	};

	const saveApplication = async (answers: ApplicationTexts) => {
		if (!delegationId) return;
		await client.mutate.updateDelegation({ __args: { id: delegationId, ...answers }, id: true });
	};

	const completeRegistration = async () => {
		if (!delegationId) {
			logger.error('Error: Delegation Data not found');
			return;
		}

		if (!(await confirmDialog({ text: m.completeSignupConfirmation() }))) return;

		const promise = client.mutate.updateDelegation({
			__args: { id: delegationId, applied: true },
			id: true
		});

		toast.promise(promise, genericPromiseToastMessages);
		await promise;
	};
</script>

{#if delegationMember && delegation && delegationId}
	<ApplicationProgress
		{conferenceId}
		{applied}
		pendingText={m.completeSignupWarningText()}
		{steps}
		{blockers}
		onComplete={userIsHeadDelegate ? completeRegistration : undefined}
	/>

	<DelegationRegistrationMembers
		{conferenceId}
		{delegationId}
		{userIsHeadDelegate}
		id="application-members"
	/>

	<DelegationPreferencesSection
		{conferenceId}
		{delegationId}
		{userIsHeadDelegate}
		{applied}
		empty={progress.roles === 0}
	/>

	<DashboardSection
		id="application-texts"
		icon="file-text"
		title={m.informationAndMotivation()}
		description={userIsHeadDelegate
			? m.informationAndMotivationDescriptionHeadDelegate()
			: m.informationAndMotivationDescriptionMember()}
	>
		<!-- Seeded once from the row as it was on mount. The dashboard keys this component by
		registration, so a different one gets a fresh form. -->
		<div class="bg-base-200 rounded-box mb-4">
			<MySchool {conferenceId} hint={m.ownSchoolDescription()} />
		</div>
		<ApplicationQuestionnaire
			initial={delegation}
			save={saveApplication}
			disabled={applied || !userIsHeadDelegate}
			showSubmitButton={!applied && userIsHeadDelegate}
			motivationLabel={m.whyDoYouWantToJoinTheConference()}
			motivationHint={m.applicationMotivationHintDelegation()}
			experienceLabel={m.howMuchExperienceDoesYourDelegationHave()}
		/>
	</DashboardSection>

	<SupervisorTable delegationMemberId={delegationMember.id} {conferenceId} />

	<RegistrationDangerZone
		{applied}
		appliedText={m.noDangerZoneOptions()}
		supportIdHtml={m.delegationIdForSupport()}
		id={delegationId}
	>
		{#if progress.members > 1}
			<button class="btn btn-outline btn-error" onclick={leaveDelegation}>
				{m.leaveDelegation()}
			</button>
		{/if}
		{#if userIsHeadDelegate}
			<button class="btn btn-outline btn-error" onclick={deleteDelegation}>
				{m.deleteDelegation()}
			</button>
		{/if}
	</RegistrationDangerZone>
{/if}
