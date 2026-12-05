import { client, type Mutation } from '#lib/api/rumbleClient/client';
import { genericPromiseToastMessages } from '#lib/utils/toast';
import { toast } from 'svelte-sonner';
import { asDocumentStatus } from '#lib/components/documents/labels';
import { formalitiesOf } from '../formalities';
import { ensureSent } from '../sections/owedEmails';

/**
 * The person's `conferenceParticipant` row: what the formalities and the conference tab show and
 * change. Both tabs read it on their own; they share the cache record.
 */
export function fetchParticipantStatus({
	userId,
	conferenceId
}: {
	userId: string;
	conferenceId: string;
}) {
	return client.liveQuery.conferenceParticipants({
		__args: { where: { conferenceId: { eq: conferenceId }, userId: { eq: userId } } },
		id: true,
		paymentStatus: true,
		mediaConsentStatus: true,
		didAttend: true,
		assignedDocumentNumber: true,
		accessCardId: true,
		postalSentAt: true,
		postalArrivedAt: true
	});
}

/** The statuses that decide what mails a person is owed, as one value. */
export const owedEmailsRevision = (
	status: Awaited<ReturnType<typeof fetchParticipantStatus>>[number] | undefined
) => status && [status.paymentStatus, status.didAttend].join();

/**
 * The status row, the status of each of the person's documents (none without a row) and what the
 * formalities tab shows of the conference.
 */
export async function fetchFormalities({
	userId,
	conferenceId
}: {
	userId: string;
	conferenceId: string;
}) {
	const [statuses, conference] = await Promise.all([
		fetchParticipantStatus({ userId, conferenceId }),
		client.liveQuery.conference({
			__args: { id: conferenceId },
			id: true,
			postalLostAfterDays: true
		})
	]);
	const participantId = statuses.at(0)?.id;
	const documents = participantId
		? await client.liveQuery.documentStatuses({
				__args: { conferenceId, participantIds: [participantId] },
				documentId: true,
				status: true
			})
		: [];
	return {
		statuses,
		conference,
		documents: documents.map(({ status }) => asDocumentStatus(status))
	};
}

/** What the person has to settle, from what `fetchFormalities` answered. */
export const personFormalities = (data: Awaited<ReturnType<typeof fetchFormalities>>) =>
	formalitiesOf({ paymentStatus: data.statuses.at(0)?.paymentStatus, documents: data.documents });

/** The mutation's own argument type minus the identifying fields `changeParticipantStatus` fills in. */
export type StatusChange = Omit<
	Parameters<Mutation['upsertConferenceParticipant']>[0],
	'id' | 'conferenceId' | 'userId'
>;

/** Changes one or more of the person's statuses, creating the row if there is none yet. */
export async function changeParticipantStatus({
	target,
	input
}: {
	target: { id: string | undefined; conferenceId: string; userId: string };
	input: StatusChange;
}) {
	const promise = client.mutate.upsertConferenceParticipant({
		__args: { ...input, ...target },
		id: true,
		mediaConsentStatus: true,
		paymentStatus: true,
		didAttend: true,
		assignedDocumentNumber: true,
		accessCardId: true
	});
	toast.promise(promise, genericPromiseToastMessages);
	await promise;
}

/** Tells the person by mail that their lost badge waits at participant care; throws if it failed. */
export async function notifyBadgeFound(participantId: string) {
	const result = await client.mutate.notifyBadgeFound({
		__args: { id: participantId },
		sent: true,
		error: true
	});
	ensureSent(result);
}
