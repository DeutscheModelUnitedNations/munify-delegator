<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { fetchTeamAccess } from '#lib/api/teamAccess';
	import { acceptsApplications } from '#lib/helpers/applicationReadiness';
	import { canManageParticipants } from '#lib/helpers/teamAccess';
	import Section from '../ui/Section.svelte';
	import ApplicationReview from './ApplicationReview.svelte';
	import ApplicationStatusActions from './ApplicationStatusActions.svelte';
	import ApplicationTexts from './ApplicationTexts.svelte';
	import WishList from './WishList.svelte';

	/** What a single participant applied with: the roles they wished for and what they wrote, and what the team made of it. */
	interface Props {
		singleParticipantId: string;
		conferenceId: string;
	}

	let { singleParticipantId, conferenceId }: Props = $props();

	async function fetchApplication({
		singleParticipantId,
		conferenceId
	}: {
		singleParticipantId: string;
		conferenceId: string;
	}) {
		const [participant, conference, access] = await Promise.all([
			client.liveQuery.singleParticipant({
				__args: { id: singleParticipantId },
				id: true,
				applied: true,
				appliedForRoles: { id: true, name: true, icon: true }
			}),
			client.liveQuery.conference({
				__args: { id: conferenceId },
				id: true,
				state: true,
				applicationDeadline: true,
				registrationDeadlineGracePeriodMinutes: true
			}),
			fetchTeamAccess(conferenceId)
		]);
		return { participant, conference, canChange: canManageParticipants(access) };
	}

	const data = $derived(await fetchApplication({ singleParticipantId, conferenceId }));
	const participant = $derived(data.participant);
	const conference = $derived(data.conference);

	const setApplied = (applied: boolean) =>
		Promise.resolve(
			client.mutate.updateSingleParticipant({
				__args: { id: singleParticipantId, applied },
				id: true,
				applied: true
			})
		);
</script>

<Section icon="note-pencil" title={m.userCardTabRegistration()} columns>
	{#snippet actions()}
		<ApplicationStatusActions
			applied={participant.applied}
			canChange={data.canChange}
			acceptsApplications={acceptsApplications({ conference })}
			registrationStage={conference.state === 'PARTICIPANT_REGISTRATION'}
			{setApplied}
		/>
	{/snippet}
	<div class="min-w-0">
		<WishList
			wishes={participant.appliedForRoles.map((role) => ({
				id: role.id,
				label: role.name ?? 'N/A',
				icon: role.icon
			}))}
		/>
		<ApplicationReview
			{conferenceId}
			applicationId={singleParticipantId}
			kind="singleParticipant"
		/>
	</div>
	<ApplicationTexts {singleParticipantId} />
</Section>
