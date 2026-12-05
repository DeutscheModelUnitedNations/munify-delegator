import { client } from '#lib/api/rumbleClient/client';

/** The columns every participant table row needs, whatever the registration type. */
const participantUser = {
	id: true,
	givenName: true,
	familyName: true,
	email: true,
	phone: true,
	birthday: true,
	gender: true,
	pronouns: true,
	foodPreference: true,
	city: true,
	country: true,
	conferenceParticipationsCount: true
} as const;

/**
 * Every registration of a conference, whatever its type, for the participants table.
 *
 * One list query per registration type for the people of one page (`userIds`), holding only what
 * the table's columns show and export. Everything else about a person is fetched by the user card when a row is opened.
 */
export async function fetchConferenceParticipants({
	conferenceId,
	userIds
}: {
	conferenceId: string;
	userIds: string[];
}) {
	const ofPeople = { conferenceId: { eq: conferenceId }, userId: { in: userIds } };
	const inConference = { where: ofPeople };
	// registrations reach the conference and the person through their participant row
	const throughParticipant = { where: { participant: ofPeople } };

	const [
		conference,
		delegationMembers,
		conferenceSupervisors,
		singleParticipants,
		teamMembers,
		participantStatuses,
		waitingListEntries
	] = await Promise.all([
		client.liveQuery.conference({
			__args: { id: conferenceId },
			state: true,
			startConference: true,
			endConference: true,
			postalLostAfterDays: true
		}),
		client.liveQuery.delegationMembers({
			__args: throughParticipant,
			isHeadDelegate: true,
			assignedCommittee: { name: true },
			school: { name: true },
			delegation: {
				assignedRole: {
					kind: true,
					name: true,
					icon: true,
					nation: { alpha2Code: true, alpha3Code: true }
				}
			},
			user: participantUser
		}),
		client.liveQuery.conferenceSupervisors({
			__args: throughParticipant,
			plansOwnAttendenceAtConference: true,
			school: { name: true },
			supervisedDelegationMembers: {
				delegation: { assignedRoleId: true }
			},
			supervisedSingleParticipants: { assignedRole: { id: true } },
			user: participantUser
		}),
		client.liveQuery.singleParticipants({
			__args: throughParticipant,
			applied: true,
			school: { name: true },
			assignedRole: { name: true, icon: true },
			user: participantUser
		}),
		client.liveQuery.teamMembers({ __args: inConference, role: true, user: participantUser }),
		client.liveQuery.conferenceParticipants({
			__args: {
				// Only the statuses of the people on this page, who are registered here and are the
				// rows the table joins them onto.
				where: ofPeople
			},
			user: { id: true },
			paymentStatus: true,
			didAttend: true,
			assignedDocumentNumber: true,
			accessCardId: true,
			postalSentAt: true,
			postalArrivedAt: true
		}),
		// whether and since when each person waits, or when they got a seat from the list; people
		// waiting without any registration are rows of their own
		client.liveQuery.waitingListEntries({
			__args: inConference,
			createdAt: true,
			assignedAt: true,
			school: { name: true },
			user: participantUser
		})
	]);

	// the documents of these people's participant rows, once the rows are known
	const participantIds = participantStatuses.map((status) => status.id);
	const documentStatuses =
		participantIds.length > 0
			? await client.liveQuery.documentStatuses({
					__args: { conferenceId, participantIds },
					participantId: true,
					status: true
				})
			: [];

	return {
		conference,
		delegationMembers,
		conferenceSupervisors,
		singleParticipants,
		teamMembers,
		participantStatuses,
		waitingListEntries,
		documentStatuses
	};
}

export type ConferenceParticipants = Awaited<ReturnType<typeof fetchConferenceParticipants>>;
