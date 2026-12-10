import { getRegistrationStatus } from '#lib/utils/registrationStatus';
import { redirect } from '@sveltejs/kit';
import type { LayoutLoad } from './$types';
import { cleanedLinkHref } from './linkCleaning';
import { registrationConference } from './registrationConference';
import { registrationRedirect } from './registrationGuard';

/**
 * Guards the registration flow: it only exists while registration is actually open - except for
 * supervisors, who may register at any point before the conference is over. Only sending an
 * application depends on the stage, and supervisors never send one.
 */
export const load: LayoutLoad = async (event) => {
	// a link pasted with whitespace in it (#779)
	const cleaned = cleanedLinkHref(event.url);
	if (cleaned) redirect(307, cleaned);

	// A supervisor's link has to work for someone who cannot read the conference yet (it only
	// shows to people who have a part in it once registration is over); the mutation checks the rest.
	if (event.url.pathname.endsWith('/supervisor')) {
		return;
	}

	const { conferenceId } = event.params;
	const conference = await registrationConference(conferenceId);
	const target = registrationRedirect({
		status: getRegistrationStatus({
			conferenceState: conference.state,
			applicationDeadline: new Date(conference.applicationDeadline)
		}),
		pathname: event.url.pathname,
		conferenceId
	});
	if (target) redirect(307, target);
};
