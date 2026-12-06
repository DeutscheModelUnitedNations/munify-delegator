import { z } from 'zod';
import { redirectToPasswordReset } from '#api/services/oidc/OIDC';
import type { RequestHandler } from './$types';

/**
 * The link to choose a new password, mailed by participant care where the provider cannot make a
 * temporary password expire: straight on to the provider's "forgot password" screen. Public, like
 * every sign-in; `email` only fills in the form.
 */
export const GET: RequestHandler = (event) => {
	const email = z.email().safeParse(event.url.searchParams.get('email'));
	return redirectToPasswordReset({ event, email: email.success ? email.data : undefined });
};
