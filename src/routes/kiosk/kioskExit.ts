import { z } from 'zod';

const leftSchema = z.object({ next: z.string() });
const refusedSchema = z.object({ attemptsLeft: z.number() });

/**
 * Leaves kiosk mode on this device (`/kiosk/exit`): with the PIN it was started with, or by
 * signing the device's account out too. Answers where to go next, or how many PINs are left.
 */
export async function leaveKioskMode({
	pin,
	signOut = false
}: {
	pin?: string;
	signOut?: boolean;
}): Promise<{ next: string } | { attemptsLeft: number }> {
	const response = await fetch('/kiosk/exit', {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ pin, signOut })
	});
	const body: unknown = await response.json().catch(() => undefined);
	const left = leftSchema.safeParse(body);
	if (response.ok && left.success) return left.data;
	const refused = refusedSchema.safeParse(body);
	if (response.status === 403 && refused.success) return refused.data;
	throw new Error(`Leaving kiosk mode failed with ${response.status}`);
}
