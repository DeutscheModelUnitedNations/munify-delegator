<script lang="ts">
	import { resolve } from '$app/paths';
	import { client } from '#lib/api/rumbleClient/client';
	import DashboardSection from '#lib/components/dashboard/DashboardSection.svelte';
	import { m } from '#lib/paraglide/messages';

	/**
	 * A participant's dashboard between the application deadline and the end of registration, as one
	 * card: a sent application takes part in the selection and waits for it; one that was never sent
	 * does not, and its people are pointed at the waiting list instead, which is open for them now
	 * (`waitingListOpen`).
	 */
	interface Props {
		conferenceId: string;
		/** The signed-in participant, whose waiting list entry decides what the card offers. */
		userId: string;
		participantType: 'delegation' | 'singleParticipant';
		/** Whether the application was sent in time, and so takes part in the selection. */
		applied: boolean;
		/** The delegation's or single participant's id, for support requests. */
		supportId: string;
	}

	let { conferenceId, userId, participantType, applied, supportId }: Props = $props();

	// Only asked for an application that was never sent: those are the people the card sends there.
	const onWaitingList = $derived(
		!applied &&
			(
				await client.liveQuery.waitingListEntries({
					__args: { where: { conferenceId: { eq: conferenceId }, userId: { eq: userId } } },
					createdAt: true
				})
			).length > 0
	);
</script>

{#snippet supportLine()}
	<p class="text-base-content/70 text-xs">
		{participantType === 'delegation'
			? m.delegationIdForSupport()
			: m.singleParticipantsIdForSupport()}
		<span class="bg-base-200 rounded-sm p-1 font-mono">{supportId}</span>
	</p>
{/snippet}

{#if applied}
	<DashboardSection
		icon="hourglass-medium"
		title={m.selectionInProgressTitle()}
		description={m.selectionInProgressDescription()}
		variant="info"
	>
		<div class="flex flex-col gap-4 text-sm">
			<div class="flex items-start gap-3">
				<i aria-hidden="true" class="ph-duotone ph-check-circle text-success text-2xl"></i>
				<div>
					<p class="font-semibold">{m.applicationCompletedTitle()}</p>
					<p>
						{participantType === 'delegation'
							? m.applicationCompletedDelegationText()
							: m.applicationCompletedSingleParticipantText()}
					</p>
				</div>
			</div>
			<p>{m.selectionInProgressDuration()} {m.selectionInProgressNoGuarantee()}</p>
			<p class="font-semibold">{m.selectionInProgressNoInquiries()}</p>
			{@render supportLine()}
		</div>
	</DashboardSection>
{:else}
	<DashboardSection
		icon="clock-user"
		title={m.applicationNotCompletedTitle()}
		description={participantType === 'delegation'
			? m.applicationNotCompletedDelegationText()
			: m.applicationNotCompletedSingleParticipantText()}
	>
		<div class="flex flex-col gap-4 text-sm">
			{#if onWaitingList}
				<p class="flex items-start gap-3">
					<i aria-hidden="true" class="ph-duotone ph-check-circle text-success text-2xl"></i>
					<!-- eslint-disable-next-line svelte/no-at-html-tags -- trusted: translation string authored in messages/ -->
					<span>{@html m.alreadyOnWaitingList()}</span>
				</p>
			{:else}
				<p>{m.applicationNotCompletedWaitingListText()}</p>
			{/if}
			<a
				href={resolve('/(authenticated)/registration/[conferenceId]/waiting-list', {
					conferenceId
				})}
				class="btn self-start {onWaitingList ? 'btn-outline' : 'btn-primary'}"
				>{onWaitingList ? m.vacanciesSlashWaitingList() : m.joinWaitingListBtn()}<i
					aria-hidden="true"
					class="ph-fill ph-arrow-right"
				></i></a
			>
			{@render supportLine()}
		</div>
	</DashboardSection>
{/if}
