import { client, type Mutation } from '#lib/api/rumbleClient/client';
import { genericPromiseToastMessages } from '#lib/utils/toast';
import { toast } from 'svelte-sonner';
import { formalitiesOf, needsGuardian } from '../formalities';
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
		termsAndConditions: true,
		guardianConsent: true,
		mediaConsent: true,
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
) =>
	status &&
	[
		status.paymentStatus,
		status.termsAndConditions,
		status.guardianConsent,
		status.mediaConsent,
		status.didAttend
	].join();

/**
 * The status row plus the two dates that decide whether a guardian has to consent: the person's
 * birthday and the conference's start.
 */
export async function fetchStatusWithAge({
	userId,
	conferenceId
}: {
	userId: string;
	conferenceId: string;
}) {
	const [statuses, user, conference] = await Promise.all([
		fetchParticipantStatus({ userId, conferenceId }),
		client.liveQuery.user({ __args: { id: userId }, id: true, birthday: true }),
		client.liveQuery.conference({
			__args: { id: conferenceId },
			id: true,
			startConference: true,
			postalLostAfterDays: true
		})
	]);
	return { statuses, user, conference };
}

/** What the person has to settle, from what `fetchStatusWithAge` answered. */
export function personFormalities({
	data,
	isConferenceSupervisor
}: {
	data: Awaited<ReturnType<typeof fetchStatusWithAge>>;
	isConferenceSupervisor: boolean;
}) {
	return formalitiesOf({
		status: data.statuses.at(0),
		needsGuardian: needsGuardian({
			isConferenceSupervisor,
			birthday: data.user.birthday,
			startConference: data.conference.startConference
		})
	});
}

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
		termsAndConditions: true,
		guardianConsent: true,
		mediaConsent: true,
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
