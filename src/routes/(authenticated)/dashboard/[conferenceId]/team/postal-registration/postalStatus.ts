import { LIST_LIMITS } from '#lib/api/listLimits';
import { client } from '#lib/api/rumbleClient/client';

/** The status fields the postal registration shows and changes. */
export const postalStatusFields = {
	id: true,
	termsAndConditions: true,
	guardianConsent: true,
	mediaConsent: true,
	mediaConsentStatus: true,
	assignedDocumentNumber: true,
	postalSentAt: true,
	agreementDetails: { field: true, state: true, source: true }
} as const;

/** A person's status row in the conference, with the postal fields; `null` when they have none. */
export async function fetchPostalStatus({
	conferenceId,
	userId
}: {
	conferenceId: string;
	userId: string;
}) {
	const statuses = await client.query.conferenceParticipants({
		__args: {
			where: { conferenceId: { eq: conferenceId }, userId: { eq: userId } },
			limit: LIST_LIMITS.own
		},
		...postalStatusFields
	});
	return statuses.at(0) ?? null;
}

export type PostalStatus = NonNullable<Awaited<ReturnType<typeof fetchPostalStatus>>>;
