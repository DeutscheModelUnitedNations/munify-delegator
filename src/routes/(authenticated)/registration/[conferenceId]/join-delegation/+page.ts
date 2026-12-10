import { redirect } from '@sveltejs/kit';
import type { PageLoad } from './$types';
import { applyHref } from '../apply/applyPaths';
import { cleanedLinkHref } from '../linkCleaning';

// The application is one form on the conference's dashboard; this link opens it on its path.
export const load: PageLoad = ({ params, url }) => {
	// the layout's load runs alongside this one: a pasted link is cleaned here too (#779)
	const cleaned = cleanedLinkHref(url);
	if (cleaned) redirect(307, cleaned);
	redirect(
		307,
		applyHref({
			conferenceId: params.conferenceId,
			path: 'joinDelegation',
			extra: { code: url.searchParams.get('code') }
		})
	);
};
