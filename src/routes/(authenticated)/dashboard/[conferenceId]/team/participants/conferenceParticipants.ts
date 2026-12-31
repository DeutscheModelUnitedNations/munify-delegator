import { LIST_LIMITS } from '#lib/api/listLimits';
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
		client.subscribe.conference({
			__args: { id: conferenceId },
			state: true,
			startConference: true,
			endConference: true,
			postalLostAfterDays: true
		}),
		client.subscribe.delegationMembers({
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
		client.subscribe.conferenceSupervisors({
			// the largest page the table shows (`PAGE_SIZES`)
			__args: { ...throughParticipant, limit: 250 },
			plansOwnAttendenceAtConference: true,
			school: { name: true },
			supervisedDelegationMembers: {
				__args: { limit: LIST_LIMITS.supervised },
				delegation: { assignedRoleId: true }
			},
			supervisedSingleParticipants: {
				__args: { limit: LIST_LIMITS.supervised },
				assignedRole: { id: true }
			},
			user: participantUser
		}),
		client.subscribe.singleParticipants({
			__args: throughParticipant,
			applied: true,
			school: { name: true },
			assignedRole: { name: true, icon: true },
			user: participantUser
		}),
		client.subscribe.teamMembers({ __args: inConference, role: true, user: participantUser }),
		client.subscribe.conferenceParticipants({
			__args: {
				// Only the statuses of the people on this page, who are registered here and are the
				// rows the table joins them onto.
				where: ofPeople
			},
			user: { id: true },
			paymentStatus: true,
			termsAndConditions: true,
			guardianConsent: true,
			mediaConsent: true,
			didAttend: true,
			assignedDocumentNumber: true,
			accessCardId: true,
			postalSentAt: true,
			postalArrivedAt: true
		}),
		// whether and since when each person waits, or when they got a seat from the list; people
		// waiting without any registration are rows of their own
		client.subscribe.waitingListEntries({
			__args: inConference,
			createdAt: true,
			assignedAt: true,
			school: { name: true },
			user: participantUser
		})
	]);

	return {
		conference,
		delegationMembers,
		conferenceSupervisors,
		singleParticipants,
		teamMembers,
		participantStatuses,
		waitingListEntries
	};
}

export type ConferenceParticipants = Awaited<ReturnType<typeof fetchConferenceParticipants>>;
