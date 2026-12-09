<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import ParticipantPaymentWidget from '#lib/components/ParticipantPaymentWidget.svelte';
	import AccessPanel from '../sections/AccessPanel.svelte';
	import CardsPanel from '../sections/CardsPanel.svelte';
	import PaymentStatusRow from '../sections/PaymentStatusRow.svelte';
	import SignedDocuments from '../sections/SignedDocuments.svelte';
	import KioskHandover from '../sections/KioskHandover.svelte';
	import { fetchTeamAccess } from '#lib/api/teamAccess';
	import { canManageParticipants } from '#lib/helpers/teamAccess';
	import PostalRecord from '../sections/PostalRecord.svelte';
	import DocumentNumberRow from '../sections/DocumentNumberRow.svelte';
	import PostalShipmentBadge from '#lib/components/postal/PostalShipmentBadge.svelte';
	import AttendanceLog from '../AttendanceLog.svelte';
	import Empty from '../ui/Empty.svelte';
	import Section from '../ui/Section.svelte';
	import { CARD_COLUMNS } from '../ui/columns';
	import { postalShipmentOf } from '#lib/helpers/postalShipment';
	import { ageAtStart } from '../personFacts';
	import { documentsProgress, goesByPost } from '../formalities';
	import {
		changeParticipantStatus,
		fetchFormalities,
		type StatusChange
	} from './participantStatus';

	/**
	 * What has to be settled with the person: the payment, them at the conference (first once it
	 * runs) and their cards side by side; below, the documents, with their post only where they go
	 * by post (a minor's guardian sheet), and beside them the attendance.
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

	/** What decides whether the documents go by post: the age, a guardian sheet, scans. */
	const [user, conference, scans, participants] = $derived(
		await Promise.all([
			client.liveQuery.user({ __args: { id: userId }, birthday: true }),
			client.liveQuery.conference({
				__args: { id: conferenceId },
				startConference: true,
				ageOfMajority: true
			}),
			statusId
				? client.liveQuery.postalScans({
						__args: { where: { conferenceParticipantId: { eq: statusId } } },
						fields: true
					})
				: [],
			statusId
				? client.liveQuery.conferenceParticipants({
						__args: { where: { id: { eq: statusId } } },
						guardianSheets: { createdAt: true }
					})
				: []
		])
	);
	const scanCount = $derived(scans.length);
	const byPost = $derived(
		goesByPost({
			// without a birthday a minor, as everywhere
			minor:
				ageAtStart({
					birthday: user.birthday,
					startConference: conference.startConference,
					ageOfMajority: conference.ageOfMajority
				})?.minor ?? true,
			guardianSheet: (participants.at(0)?.guardianSheets.length ?? 0) > 0,
			sentAt: status?.postalSentAt,
			arrivedAt: status?.postalArrivedAt,
			documentNumber: status?.assignedDocumentNumber,
			scans: scanCount
		})
	);

	/** Participant care hands a device to finish the documents on, while some are left to do. */
	const canHandOver = $derived(
		canManageParticipants(await fetchTeamAccess(conferenceId)) && progress.done < progress.total
	);

	const change = (input: StatusChange) =>
		changeParticipantStatus({ target: { id: statusId, conferenceId, userId }, input });
</script>

{#snippet onSiteSection()}
	{#if access && status}
		<AccessPanel {userId} {conferenceId} />
	{/if}
{/snippet}

{#snippet cardsSection()}
	{#if access && status}
		<CardsPanel {userId} {conferenceId} />
	{/if}
{/snippet}

{#snippet paymentStatus()}<PaymentStatusRow {status} {change} />{/snippet}

{#snippet paymentSection()}
	<Section icon="money" title={m.userCardPayment()} status={paymentStatus}>
		<ParticipantPaymentWidget {userId} {conferenceId} />
		{#if !status}
			<Empty icon="info" text={m.noParticipantStatusYet()} />
		{/if}
	</Section>
{/snippet}

{#snippet postBadge()}
	{#if byPost && statusId}
		<span title={m.postalShipmentHint()}>
			<PostalShipmentBadge
				{shipment}
				sentAt={status?.postalSentAt}
				arrivedAt={status?.postalArrivedAt}
			/>
		</span>
	{/if}
{/snippet}

{#snippet filing()}
	{#if byPost && statusId}
		<DocumentNumberRow
			assignedDocumentNumber={status?.assignedDocumentNumber ?? undefined}
			onSave={(number) =>
				change({ assignedDocumentNumber: number, assignNextDocumentNumber: !number })}
		/>
	{/if}
{/snippet}

{#snippet post()}
	{#if byPost && statusId}
		<PostalRecord {userId} {conferenceId} conferenceParticipantId={statusId} {scanCount} />
	{/if}
{/snippet}

<div class="flex flex-col gap-6">
	<div class={[CARD_COLUMNS, 'gap-y-6']}>
		{#if onSite}
			{@render onSiteSection()}
			{@render paymentSection()}
		{:else}
			{@render paymentSection()}
			{@render onSiteSection()}
		{/if}
		{@render cardsSection()}
	</div>
	<!-- The documents, and beside them the attendance, two columns where they fit -->
	{#if statusId}
		<div class="grid items-start gap-x-12 gap-y-6 xl:grid-cols-2">
			<div class="min-w-0">
				<SignedDocuments
					{conferenceId}
					participantId={statusId}
					subtitle={progress.total > 0
						? m.userCardDoneOf({ count: progress.done, total: progress.total })
						: undefined}
					badge={byPost ? postBadge : undefined}
					filing={byPost ? filing : undefined}
					{post}
				/>
				{#if canHandOver}
					<KioskHandover {userId} {conferenceId} participantId={statusId} />
				{/if}
			</div>
			{#if access}
				<div class="min-w-0">
					<Section icon="clipboard-text" title={m.attendanceLog()}>
						<AttendanceLog {userId} {conferenceId} />
					</Section>
				</div>
			{/if}
		</div>
	{/if}
</div>
