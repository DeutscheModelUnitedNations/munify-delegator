<script lang="ts">
	import type { ConferencestateEnum } from '#lib/api/rumbleClient/client';
	import RegistrationStatusLight from '#lib/components/RegistrationStatusLight.svelte';
	import { getRegistrationStatus } from '#lib/utils/registrationStatus';
	import { getWaitingListStatus } from '#lib/helpers/waitingListStatus';

	interface Props {
		conference: {
			title: string;
			state: ConferencestateEnum;
			applicationDeadline: Date;
			registrationDeadlineGracePeriodMinutes: number;
			assignmentReleased: boolean;
			totalSeats: number;
			totalParticipants: number;
			waitingListLength: number;
		};
	}

	let { conference }: Props = $props();

	let registrationStatus = $derived(getRegistrationStatus({ conference }));

	// Until the assignment is released nobody holds a seat, so how long the list is says nothing yet.
	let waitingListStatus = $derived(
		conference.assignmentReleased
			? getWaitingListStatus({
					seats: conference.totalSeats,
					participants: conference.totalParticipants,
					listEntries: conference.waitingListLength
				})
			: undefined
	);
</script>

{#if registrationStatus !== 'CLOSED'}
	<div class="flex items-center gap-2">
		<RegistrationStatusLight size="lg" {waitingListStatus} {registrationStatus} />
		{conference.title}
	</div>
{/if}
