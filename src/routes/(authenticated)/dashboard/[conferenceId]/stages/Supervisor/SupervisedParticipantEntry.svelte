<script lang="ts">
	import DelegationStatusTableEntry from '#lib/components/delegationStatusTable/Entry.svelte';
	import formatNames from '#lib/helpers/formatNames';
	import { client } from '#lib/api/rumbleClient/client';
	import { documentsAdministrativeStatusOfEntries } from '#lib/documents/status';
	import type { SupervisedUser } from './supervisedParticipant';

	/**
	 * A supervised participant's row in a status table. Postal and payment status only matter once
	 * participants are registered individually rather than by state participant registration.
	 */
	interface Props {
		user: SupervisedUser;
		conferenceId: string;
		isStateParticipantRegistration: boolean;
		headDelegate?: boolean;
		committee?: string;
		withPaperCount?: boolean;
		paperCount?: number;
	}

	let {
		user,
		conferenceId,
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
	/** Pending while the conference published no documents to sign. */
	const documentsStatus = $derived(documentsAdministrativeStatusOfEntries(documentStatuses));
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
	withDocumentsStatus={!isStateParticipantRegistration}
	{withPaperCount}
	{paperCount}
	{documentsStatus}
	paymentStatus={participantStatus?.paymentStatus}
/>
