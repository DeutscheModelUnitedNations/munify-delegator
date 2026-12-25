import { client } from '#lib/api/rumbleClient/client';
import { EMAIL_READABLE } from '#lib/api/readableEmail';

/*
 * The user's non-null columns that the API masks for some readers. Selecting one for a reader who
 * may not see it fails the whole query, so they are asked for through the `users` list with a
 * condition on each: one that every stored row meets, but that matches only rows exposing the
 * column (see `EMAIL_READABLE`). A reader who may not see them gets an empty list.
 */

/** The person's email address, or an empty list where the reader may not see it. */
export function fetchReadableEmail(userId: string) {
	return client.liveQuery.users({
		__args: { where: { id: { eq: userId }, ...EMAIL_READABLE }, limit: 1 },
		email: true
	});
}

const PRESENT = { isNotNull: true } as const;

/** The person's account, or an empty list where the reader may not see all of it. */
export function fetchReadableAccount(userId: string) {
	return client.liveQuery.users({
		__args: {
			where: {
				id: { eq: userId },
				locale: PRESENT,
				preferredUsername: PRESENT,
				wantsToReceiveGeneralInformation: PRESENT,
				wantsJoinTeamInformation: PRESENT
			},
			limit: 1
		},
		locale: true,
		createdAt: true,
		preferredUsername: true,
		wantsToReceiveGeneralInformation: true,
		wantsJoinTeamInformation: true
	});
}
