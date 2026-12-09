import type { AdministrativestatusEnum } from '#lib/api/rumbleClient/client';

/** What a supervisor sees of a participant they supervise: contact details and paperwork status. */
export const supervisedUserSelection = {
	id: true,
	givenName: true,
	familyName: true,
	pronouns: true,
	email: true,
	birthday: true,
	conferenceParticipants: {
		paymentStatus: true,
		conference: { id: true }
	}
} as const;

export interface SupervisedUser {
	id: string;
	givenName: string | null;
	familyName: string | null;
	pronouns: string | null;
	email: string;
	birthday: Date | null;
	conferenceParticipants: {
		id: string;
		paymentStatus: AdministrativestatusEnum;
		conference: { id: string };
	}[];
}
