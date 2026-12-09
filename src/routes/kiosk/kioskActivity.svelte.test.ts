import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { KIOSK_HEARTBEAT_SECONDS, KIOSK_IDLE_MINUTES } from '#lib/kiosk/kiosk';

const kioskHeartbeat = vi.fn(async () => true);
vi.mock('#lib/api/rumbleClient/client', () => ({ client: { mutate: { kioskHeartbeat } } }));

const { createKioskActivity } = await import('./kioskActivity.svelte');

const touch = () => window.dispatchEvent(new Event('pointerdown'));

describe('createKioskActivity', () => {
	let stop: (() => void) | undefined;

	beforeEach(() => {
		vi.useFakeTimers();
		kioskHeartbeat.mockClear();
	});

	afterEach(() => {
		stop?.();
		vi.useRealTimers();
	});

	test('tells the server now and then while the device is used', () => {
		const activity = createKioskActivity();
		stop = activity.start();
		touch();
		touch();
		expect(kioskHeartbeat).toHaveBeenCalledTimes(1);
		vi.advanceTimersByTime(KIOSK_HEARTBEAT_SECONDS * 1000);
		touch();
		expect(kioskHeartbeat).toHaveBeenCalledTimes(2);
	});

	test('turns idle once nobody used the device for a while', () => {
		const activity = createKioskActivity();
		stop = activity.start();
		vi.advanceTimersByTime((KIOSK_IDLE_MINUTES - 1) * 60_000);
		touch();
		vi.advanceTimersByTime((KIOSK_IDLE_MINUTES - 1) * 60_000);
		expect(activity.idle).toBe(false);
		vi.advanceTimersByTime(2 * 60_000);
		expect(activity.idle).toBe(true);
	});

	test('stops listening once stopped', () => {
		const activity = createKioskActivity();
		activity.start()();
		touch();
		expect(kioskHeartbeat).not.toHaveBeenCalled();
	});
});
