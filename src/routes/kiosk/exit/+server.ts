import { error, json, type RequestEvent } from '@sveltejs/kit';
import { z } from 'zod';
import { leaveKiosk } from '#api/handlers/kioskSession/kioskSessionService';
import { OIDC } from '#api/services/oidc/OIDC';
import { KIOSK_COOKIE } from '#lib/kiosk/kiosk';
import type { RequestHandler } from './$types';

const exitSchema = z.object({
	pin: z.string().max(20).optional(),
	/** Leave kiosk mode by signing the device's account out too: for a forgotten PIN. */
	signOut: z.boolean().default(false)
});

/**
 * Leaves kiosk mode on the device (`leaveKiosk`): the session ends and the device forgets it.
 * Answers where to go next: the start page, or the provider's sign-out; 403 with the attempts
 * left for a wrong PIN.
 */
export const POST: RequestHandler = async (event) => {
	const device = event.locals.kiosk;
	if (!device) error(404, 'Not in kiosk mode');
	const parsed = exitSchema.safeParse(await event.request.json().catch(() => undefined));
	if (!parsed.success) error(400, 'Invalid request');

	const { left, attemptsLeft } = await leaveKiosk({ device, ...parsed.data });
	if (!left) return json({ left, attemptsLeft }, { status: 403 });
	event.cookies.delete(KIOSK_COOKIE, { path: '/' });
	return json({ left, next: await nextAfterLeaving({ event, signOut: parsed.data.signOut }) });
};

/** The start page, or the provider's sign-out when the device's account signs out too. */
async function nextAfterLeaving({ event, signOut }: { event: RequestEvent; signOut: boolean }) {
	if (!signOut || !event.locals.oidc) return '/';
	return (await OIDC.getLogoutUrl(event)).toString();
}
