<script lang="ts">
	import DelegationStatusTableEntry from '#lib/components/delegationStatusTable/Entry.svelte';
	import formatNames from '#lib/helpers/formatNames';
	import { ofAgeAtConference } from '#lib/helpers/ageChecker';
	import getSimplifiedPostalStatus from '#lib/helpers/getSimplifiedPostalStatus';
	import { downloadPostalRegistration } from '#lib/api/postalRegistrationPdf';
	import { client } from '#lib/api/rumbleClient/client';
	import { asDocumentStatus } from '#lib/components/documents/labels';
	import { documentsStatusOf, postalStatusOfDocuments } from '#lib/documents/status';
	import type { PostalConference, SupervisedUser } from './supervisedParticipant';

	/**
	 * A supervised participant's row in a status table. Postal and payment status only matter once
	 * participants are registered individually rather than by state participant registration.
	 */
	interface Props {
		user: SupervisedUser;
		conferenceId: string;
		conference: PostalConference;
		isStateParticipantRegistration: boolean;
		headDelegate?: boolean;
		committee?: string;
		withPaperCount?: boolean;
		paperCount?: number;
	}

	let {
		user,
		conferenceId,
		conference,
		isStateParticipantRegistration,
		headDelegate,
		committee,
		withPaperCount,
		paperCount
	}: Props = $props();

	const participantStatus = $derived(
		user.conferenceParticipants.find((x) => x.conference.id === conferenceId)
	);
	const participantId = $derived(participantStatus?.id);
	const documentStatuses = $derived(
		participantId
			? await client.liveQuery.documentStatuses({
					__args: { conferenceId, participantIds: [participantId] },
					status: true
				})
			: []
	);
	/** Once the conference publishes documents to sign, they decide; before, the paper flow. */
	const postalStatus = $derived(
		documentStatuses.length > 0
			? postalStatusOfDocuments(
					documentsStatusOf(documentStatuses.map((entry) => asDocumentStatus(entry.status)))
				)
			: getSimplifiedPostalStatus({
					participantStatus,
					ofAge: ofAgeAtConference({
						startConference: conference.startConference,
						dateOfBirth: user.birthday
					})
				})
	);
</script>

<DelegationStatusTableEntry
	name={formatNames({
		givenName: user.givenName ?? undefined,
		familyName: user.familyName ?? undefined
	})}
	pronouns={user.pronouns ?? ''}
	{headDelegate}
	email={user.email}
	{committee}
	withPaymentStatus={!isStateParticipantRegistration}
	withPostalStatus={!isStateParticipantRegistration}
	{withPaperCount}
	{paperCount}
	downloadPostalDocuments={conference.unlockPostals
		? () => downloadPostalRegistration({ userId: user.id, conferenceId })
		: undefined}
	postalSatus={postalStatus}
	paymentStatus={participantStatus?.paymentStatus}
/>
