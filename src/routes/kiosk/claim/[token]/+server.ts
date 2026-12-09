import { redirect } from '@sveltejs/kit';
import { kioskCookieOptions } from '#api/handlers/kioskSession/kioskHandle';
import { claimOnDevice } from '#api/handlers/kioskSession/kioskSessionService';
import { KIOSK_COOKIE, KIOSK_PATH } from '#lib/kiosk/kiosk';
import type { RequestHandler } from './$types';

/**
 * Opens a kiosk session on the device following its link (the QR code in the user card, or "this
 * device" there; `claimOnDevice`). `locals.oidc` is the account signed in on the device, also
 * while it is in kiosk mode. Refused, the kiosk page says why.
 */
export const GET: RequestHandler = async ({ params, cookies, locals }) => {
	const outcome = await claimOnDevice({
		claimToken: params.token,
		deviceHasAccount: locals.oidc !== undefined,
		previousSessionId: locals.kiosk?.sessionId
	});
	if ('refused' in outcome) redirect(303, `${KIOSK_PATH}?claim=${outcome.refused}`);
	cookies.set(KIOSK_COOKIE, outcome.deviceToken, kioskCookieOptions());
	redirect(303, KIOSK_PATH);
};
