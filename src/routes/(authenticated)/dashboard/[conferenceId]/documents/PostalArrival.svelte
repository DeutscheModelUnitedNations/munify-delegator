<script lang="ts">
	import StageBar from '#lib/components/flowSteps/StageBar.svelte';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { daysBetween, type PostalShipment } from '#lib/helpers/postalShipment';

	/**
	 * Waiting for the guardians' document, as a card: where it is (a badge and the stages sent,
	 * arrived), and what to do when it does not come. Like the payment's arrival step; it ends when a
	 * scan or a status of the team says it is here. Where to send it stays under its own step.
	 */
	interface Props {
		conferenceId: string;
		shipment: PostalShipment;
		sentAt: Date | null;
		arrivedAt: Date | null;
		lostAfterDays: number;
		/** Whether the chats reach participant care (supervisors take no part in them). */
		canMessage: boolean;
	}

	let { conferenceId, shipment, sentAt, arrivedAt, lostAfterDays, canMessage }: Props = $props();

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

	const BADGES: Record<PostalShipment, { label: () => string; class: string }> = {
		NOT_SENT: { label: m.postalShipmentNotSent, class: 'badge-ghost' },
		IN_TRANSIT: { label: m.postalShipmentInTransit, class: 'badge-info' },
		POSSIBLY_LOST: { label: m.postalShipmentPossiblyLost, class: 'badge-warning' },
		ARRIVED: { label: m.postalShipmentArrived, class: 'badge-success' }
	};
	const badge = $derived(BADGES[shipment]);
	/** It may be lost: the person is to get in touch. */
	const lost = $derived(shipment === 'POSSIBLY_LOST' && sentAt ? sentAt : undefined);
</script>

<section
	class="border-base-300 rounded-box flex flex-col gap-4 border p-4"
	data-testid="postal-arrival"
>
	<header class="flex flex-wrap items-center justify-between gap-2">
		<h3 class="flex items-center gap-2 font-bold">
			<i aria-hidden="true" class="ph-duotone ph-envelope-simple text-xl"></i>
			{m.userCardGuardianSheet()}
		</h3>
		<span class={['badge badge-soft', badge.class]}>{badge.label()}</span>
	</header>

	<StageBar label={m.postalStagesLabel()} {stages} />

	{#if lost}
		<div role="alert" class="alert alert-warning">
			<i aria-hidden="true" class="ph-duotone ph-warning text-2xl"></i>
			<div class="flex flex-col gap-2">
				<span>
					{m.postalPossiblyLostText({ days: daysBetween({ from: lost, to: new Date() }) })}
				</span>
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
		<p class="text-base-content/70 flex items-start gap-2 text-sm">
			<i
				aria-hidden="true"
				class={[
					'ph-duotone mt-0.5 text-base',
					shipment === 'ARRIVED' ? 'ph-mailbox' : 'ph-hourglass-medium'
				]}
			></i>
			<span>
				{shipment === 'ARRIVED'
					? m.postalArrivedText()
					: m.postalInTransitText({ days: lostAfterDays })}
			</span>
		</p>
	{/if}
</section>
