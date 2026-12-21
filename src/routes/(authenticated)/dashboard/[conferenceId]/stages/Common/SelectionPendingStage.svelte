<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages';
	import SelectionInProgressNotice from './SelectionInProgressNotice.svelte';

	/** A participant's dashboard between the application deadline and the end of registration. */
	interface Props {
		conferenceId: string;
		participantType: 'delegation' | 'singleParticipant';
		/** Whether the application was sent in time, and so takes part in the selection. */
		applied: boolean;
		/** The delegation's or single participant's id, for support requests. */
		supportId: string;
	}

	let { conferenceId, participantType, applied, supportId }: Props = $props();
</script>

<SelectionInProgressNotice />

{#if applied}
	<section role="alert" class="alert alert-success w-full">
		<i aria-hidden="true" class="ph-duotone ph-check-circle text-3xl"></i>
		<div class="flex flex-col">
			<p class="font-bold">{m.applicationCompletedTitle()}</p>
			<p class="mt-2">
				{participantType === 'delegation'
					? m.applicationCompletedDelegationText()
					: m.applicationCompletedSingleParticipantText()}
			</p>
		</div>
	</section>
{:else}
	<section role="alert" class="alert alert-warning w-full">
		<i aria-hidden="true" class="ph-duotone ph-warning text-3xl"></i>
		<div class="flex flex-col">
			<p class="font-bold">{m.applicationNotCompletedTitle()}</p>
			<p class="mt-2">
				{participantType === 'delegation'
					? m.applicationNotCompletedDelegationText()
					: m.applicationNotCompletedSingleParticipantText()}
			</p>
		</div>
	</section>

	<!-- The selection runs only while the waiting list is open (`waitingListOpen`), and an
	     application that was never sent takes no part in it, so its people may join the list now. -->
	<section class="alert alert-info w-full">
		<i aria-hidden="true" class="ph-duotone ph-clock-user text-3xl"></i>
		<div class="flex flex-col gap-2">
			<p class="font-bold">{m.joinWaitingList()}</p>
			<p>{m.applicationNotCompletedWaitingListText()}</p>
			<a
				href={resolve('/(authenticated)/registration/[conferenceId]/waiting-list', {
					conferenceId
				})}
				class="btn btn-sm self-start"
				>{m.joinWaitingListBtn()}<i aria-hidden="true" class="ph-fill ph-arrow-right"></i></a
			>
		</div>
	</section>
{/if}

<p class="text-xs">
	{participantType === 'delegation'
		? m.delegationIdForSupport()
		: m.singleParticipantsIdForSupport()}
	<span class="bg-base-200 rounded-sm p-1 font-mono">{supportId}</span>
</p>
