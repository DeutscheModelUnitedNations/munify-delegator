import { error } from '@sveltejs/kit';
import { client } from '#lib/api/rumbleClient/client';
import { hasErrorCode } from '#lib/api/errorCodes';
import { m } from '#lib/paraglide/messages';

/**
 * What the registration flow needs of the conference a link names. A conference that does not
 * exist (or that the caller may not read) answers a 404 rather than an unexpected error (#779).
 */
export async function registrationConference(conferenceId: string) {
	try {
		return await client.query.conference({
			__args: { id: conferenceId },
			state: true,
			applicationDeadline: true,
			registrationDeadlineGracePeriodMinutes: true
		});
	} catch (err) {
		if (hasErrorCode({ err, code: 'NOT_FOUND' })) error(404, m.conferenceNotFound());
		throw err;
	}
}
