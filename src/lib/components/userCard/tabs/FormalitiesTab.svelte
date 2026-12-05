<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import ParticipantPaymentWidget from '#lib/components/ParticipantPaymentWidget.svelte';
	import AccessPanel from '../sections/AccessPanel.svelte';
	import FormalityRecords from '../sections/FormalityRecords.svelte';
	import PaymentStatusRow from '../sections/PaymentStatusRow.svelte';
	import PhotoStatus from '../sections/PhotoStatus.svelte';
	import SignedDocuments from '../sections/SignedDocuments.svelte';
	import Empty from '../ui/Empty.svelte';
	import Section from '../ui/Section.svelte';
	import { CARD_COLUMNS } from '../ui/columns';
	import DocumentNumberRow from '../sections/DocumentNumberRow.svelte';
	import InfoRow from '../sections/InfoRow.svelte';
	import PostalShipmentBadge from '#lib/components/postal/PostalShipmentBadge.svelte';
	import { postalShipmentOf } from '#lib/helpers/postalShipment';
	import { documentsProgress } from '../formalities';
	import {
		changeParticipantStatus,
		fetchFormalities,
		type StatusChange
	} from './participantStatus';

	/**
	 * What has to be settled with the person, one column per topic: the payment, the documents, and
	 * them at the conference, which comes first once it runs. What is rarely needed is folded.
	 */
	interface Props {
		userId: string;
		conferenceId: string;
		/** A confirmed place at the conference, which the access card and attendance go with */
		access: boolean;
		/** The conference runs or is over, so letting the person in comes first */
		onSite: boolean;
	}

	let { userId, conferenceId, access, onSite }: Props = $props();

	const data = $derived(await fetchFormalities({ userId, conferenceId }));
	const status = $derived(data.statuses.at(0));
	const statusId = $derived(status?.id);
	const progress = $derived(documentsProgress(data.documents));
	const shipment = $derived(
		postalShipmentOf({
			sentAt: status?.postalSentAt,
			arrivedAt: status?.postalArrivedAt,
			lostAfterDays: data.conference.postalLostAfterDays
		})
	);

	const change = (input: StatusChange) =>
		changeParticipantStatus({ target: { id: statusId, conferenceId, userId }, input });
</script>

{#snippet onSiteSection()}
	{#if access && status}
		<AccessPanel {userId} {conferenceId} />
	{/if}
{/snippet}

{#snippet paymentSection()}
	<Section icon="money" title={m.userCardPayment()}>
		<PaymentStatusRow {status} {change} />
		<ParticipantPaymentWidget {userId} {conferenceId} />
		{#if !status}
			<Empty icon="info" text={m.noParticipantStatusYet()} />
		{/if}
	</Section>
{/snippet}

{#snippet documentsSection()}
	<Section
		icon="envelope-open"
		title={m.userCardDocuments()}
		subtitle={progress.total > 0
			? m.userCardDoneOf({ count: progress.done, total: progress.total })
			: undefined}
	>
		{#if status}
			<InfoRow icon="camera" title={m.mediaConsentStatus()}>
				<PhotoStatus {status} {change} />
			</InfoRow>
			<InfoRow icon="truck" title={m.postalShipment()} hint={m.postalShipmentHint()}>
				<span>
					<PostalShipmentBadge
						{shipment}
						sentAt={status.postalSentAt}
						arrivedAt={status.postalArrivedAt}
					/>
				</span>
			</InfoRow>
		{/if}
		<DocumentNumberRow
			assignedDocumentNumber={status?.assignedDocumentNumber ?? undefined}
			onSave={(number) =>
				change({ assignedDocumentNumber: number, assignNextDocumentNumber: !number })}
		/>
	</Section>
{/snippet}

<!-- Where only two columns fit, the first two sections share one -->
<div class={[CARD_COLUMNS, 'gap-y-6']}>
	<div class="flex min-w-0 flex-col gap-6 group-data-wide/card:min-[1760px]:contents">
		{#if onSite}
			{@render onSiteSection()}
			{@render paymentSection()}
		{:else}
			{@render paymentSection()}
			{@render documentsSection()}
		{/if}
	</div>
	{#if onSite}
		{@render documentsSection()}
	{:else}
		{@render onSiteSection()}
	{/if}
	{#if statusId}
		<div class="col-span-full min-w-0">
			<SignedDocuments {conferenceId} participantId={statusId} />
		</div>
		<!-- Across the columns, the scans and the attendance one tab at a time -->
		<div class="border-base-content/15 col-span-full min-w-0 border-t pt-3">
			<FormalityRecords
				{userId}
				{conferenceId}
				conferenceParticipantId={statusId}
				access={access && !!status}
			/>
		</div>
	{/if}
</div>
