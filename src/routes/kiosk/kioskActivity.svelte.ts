import { client } from '#lib/api/rumbleClient/client';
import { logger } from '#lib/logger';
import { KIOSK_HEARTBEAT_SECONDS, KIOSK_IDLE_MINUTES } from '#lib/kiosk/kiosk';

/**
 * Whether the device in kiosk mode is in use: every touch, key or scroll counts. While it is, the
 * server hears about it now and then (`kioskHeartbeat`), so the session does not end for being
 * idle; once nobody used it for `KIOSK_IDLE_MINUTES`, `idle` turns true and the page locks (the
 * server ends the session at its next request).
 */
export function createKioskActivity() {
	let lastInput = Date.now();
	let lastBeat = 0;
	let idle = $state(false);

	function noteInput() {
		lastInput = Date.now();
		if (idle || lastInput - lastBeat < KIOSK_HEARTBEAT_SECONDS * 1000) return;
		lastBeat = lastInput;
		void Promise.resolve(client.mutate.kioskHeartbeat()).catch((error: unknown) =>
			logger.warn('Telling the server the kiosk device is in use failed', error)
		);
	}

	function check() {
		if (Date.now() - lastInput >= KIOSK_IDLE_MINUTES * 60_000) idle = true;
	}

	/** Listens on the window from now on; answers the function that stops it. */
	function start() {
		const events = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;
		for (const name of events) window.addEventListener(name, noteInput, { passive: true });
		const timer = setInterval(check, 15_000);
		return () => {
			for (const name of events) window.removeEventListener(name, noteInput);
			clearInterval(timer);
		};
	}

	return {
		get idle() {
			return idle;
		},
		start
	};
}
