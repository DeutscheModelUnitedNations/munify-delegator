import { client } from '#lib/api/rumbleClient/client';
import { documentSummaries } from '../participants/dataTransform';

/**
 * Every participant status of one conference with the person's documents as one status, keyed by
 * the user it belongs to. The registration lists and the status export both join their rows
 * against this.
 */
export async function fetchParticipantStatusesByUser(conferenceId: string) {
	const [statuses, documentStatuses] = await Promise.all([
		client.query.conferenceParticipants({
			__args: { where: { conferenceId: { eq: conferenceId } } },
			id: true,
			userId: true,
			paymentStatus: true,
			didAttend: true
		}),
		client.query.documentStatuses({
			__args: { conferenceId },
			participantId: true,
			status: true
		})
	]);
	const documents = documentSummaries(documentStatuses);
	return new Map(
		statuses.map((status) => [
			status.userId,
			{
				paymentStatus: status.paymentStatus,
				didAttend: status.didAttend,
				// no entries: the conference asks this person to sign nothing
				documentsStatus: documents.get(status.id) ?? 'NOT_REQUIRED'
			}
		])
	);
}

/** When the conference starts and its age of majority, which decide who counts as of age. */
export async function fetchConferenceAge(conferenceId: string) {
	const conference = await client.query.conference({
		__args: { id: conferenceId },
		id: true,
		startConference: true,
		ageOfMajority: true
	});
	return { startConference: conference.startConference, ageOfMajority: conference.ageOfMajority };
}
