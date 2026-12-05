<script lang="ts">
	import StageBar from '#lib/components/flowSteps/StageBar.svelte';
	import { resolve } from '$app/paths';
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { daysBetween, type PostalShipment } from '#lib/helpers/postalShipment';

	/**
	 * Waiting for the documents: sent, then arrived, and what to do when they do not. Like the
	 * payment's arrival step; it ends when a scan or a status of the team says they are here.
	 */
	interface Props {
		conferenceId: string;
		shipment: PostalShipment;
		sentAt: Date | null;
		arrivedAt: Date | null;
		lostAfterDays: number;
		/** Whether the chats reach participant care (supervisors take no part in them). */
		canMessage: boolean;
		/** The download and the address, to look them up again. */
		sending: Snippet;
	}

	let { conferenceId, shipment, sentAt, arrivedAt, lostAfterDays, canMessage, sending }: Props =
		$props();

	const onDay = (date: Date) => new Date(date).toLocaleDateString(getLocale());
	const stages = $derived([
		{
			label: m.postalStageSent(),
			at: sentAt ? m.paymentStageReportedOn({ date: onDay(sentAt) }) : '',
			done: !!sentAt || !!arrivedAt
		},
		{
			label: m.postalStageArrived(),
			at: arrivedAt ? onDay(arrivedAt) : m.paymentStageStillOpen(),
			done: !!arrivedAt
		}
	]);
</script>

<div class="flex flex-col gap-4">
	<StageBar label={m.postalStagesLabel()} {stages} />

	{#if shipment === 'ARRIVED'}
		<div role="status" class="alert alert-success alert-soft">
			<i aria-hidden="true" class="ph-duotone ph-mailbox text-2xl"></i>
			<span>{m.postalArrivedText()}</span>
		</div>
	{:else if shipment === 'POSSIBLY_LOST' && sentAt}
		<div role="alert" class="alert alert-warning">
			<i aria-hidden="true" class="ph-duotone ph-warning text-2xl"></i>
			<div class="flex flex-col gap-2">
				<span
					>{m.postalPossiblyLostText({ days: daysBetween({ from: sentAt, to: new Date() }) })}</span
				>
				{#if canMessage}
					<a
						class="btn btn-sm self-start"
						href={resolve('/(authenticated)/dashboard/[conferenceId]/messages', { conferenceId })}
					>
						<i aria-hidden="true" class="ph-duotone ph-chat-circle-text"></i>
						{m.postalContactParticipantCare()}
					</a>
				{/if}
			</div>
		</div>
	{:else}
		<div role="note" class="alert alert-info">
			<i aria-hidden="true" class="ph-duotone ph-hourglass-medium text-2xl"></i>
			<span>{m.postalInTransitText({ days: lostAfterDays })}</span>
		</div>
	{/if}

	{#if shipment !== 'ARRIVED'}
		<details class="bg-base-200 p-4">
			<summary class="cursor-pointer font-bold">{m.postalShowSending()}</summary>
			<div class="mt-4">{@render sending()}</div>
		</details>
	{/if}
</div>
