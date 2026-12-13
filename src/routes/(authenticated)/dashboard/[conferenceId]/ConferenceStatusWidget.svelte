<script lang="ts">
	import type { MyConferenceParticipation } from '#lib/api/myConferenceParticipation';
	import DashboardSection from '#lib/components/dashboard/DashboardSection.svelte';
	import PersonalStatusSteps from '#lib/components/dashboard/PersonalStatusSteps.svelte';
	import { m } from '#lib/paraglide/messages';

	interface Props {
		conferenceId: string;
		status?: MyConferenceParticipation['participantStatus'];
		/** The participant whose survey answers count as steps; supervisors answer no surveys. */
		surveyUserId?: string;
	}

	let { conferenceId, status, surveyUserId }: Props = $props();
</script>

<DashboardSection
	icon="clipboard-text"
	title={m.personalStatus()}
	description={m.personalStatusDescription()}
>
	<PersonalStatusSteps
		{conferenceId}
		participantId={status?.id}
		paymentStatus={status?.paymentStatus}
		{surveyUserId}
	/>
</DashboardSection>
