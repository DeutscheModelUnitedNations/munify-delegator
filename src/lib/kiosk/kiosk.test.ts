import { describe, expect, test } from 'vitest';
import { heartbeatDue, isKioskPin, kioskAllowsPath, kioskStateOf } from './kiosk';

const now = new Date('2026-12-10T09:00:00Z');
const minutesAgo = (minutes: number) => new Date(now.getTime() - minutes * 60_000);
const inMinutes = (minutes: number) => new Date(now.getTime() + minutes * 60_000);

describe('kioskStateOf', () => {
	test('waits for its link until the link expires', () => {
		const waiting = {
			claimExpiresAt: inMinutes(5),
			claimedAt: null,
			lastSeenAt: null,
			endedAt: null
		};
		expect(kioskStateOf({ session: waiting, now })).toBe('WAITING');
		expect(kioskStateOf({ session: { ...waiting, claimExpiresAt: minutesAgo(1) }, now })).toBe(
			'EXPIRED'
		);
	});

	test('runs on its device while it is in use', () => {
		const session = {
			claimExpiresAt: minutesAgo(20),
			claimedAt: minutesAgo(30),
			lastSeenAt: minutesAgo(2),
			endedAt: null
		};
		expect(kioskStateOf({ session, now })).toBe('OPEN');
	});

	test('ends once its device was quiet for ten minutes', () => {
		const session = {
			claimExpiresAt: minutesAgo(20),
			claimedAt: minutesAgo(30),
			lastSeenAt: minutesAgo(10),
			endedAt: null
		};
		expect(kioskStateOf({ session, now })).toBe('ENDED');
	});

	test('counts from the claim when the device never showed up again', () => {
		const session = {
			claimExpiresAt: inMinutes(5),
			claimedAt: minutesAgo(3),
			lastSeenAt: null,
			endedAt: null
		};
		expect(kioskStateOf({ session, now })).toBe('OPEN');
	});

	test('stays ended', () => {
		const session = {
			claimExpiresAt: inMinutes(5),
			claimedAt: minutesAgo(1),
			lastSeenAt: now,
			endedAt: minutesAgo(1)
		};
		expect(kioskStateOf({ session, now })).toBe('ENDED');
	});
});

describe('heartbeatDue', () => {
	test('notes a device not seen yet and one seen half a heartbeat ago', () => {
		expect(heartbeatDue({ lastSeenAt: null, now })).toBe(true);
		expect(heartbeatDue({ lastSeenAt: minutesAgo(1), now })).toBe(true);
	});

	test('skips a device seen just now', () => {
		expect(heartbeatDue({ lastSeenAt: new Date(now.getTime() - 5_000), now })).toBe(false);
	});
});

describe('isKioskPin', () => {
	test.each(['1234', '123456'])('takes %s', (pin) => expect(isKioskPin(pin)).toBe(true));
	test.each(['123', '1234567', '12a4', ' 1234', ''])('refuses %j', (pin) =>
		expect(isKioskPin(pin)).toBe(false)
	);
});

describe('kioskAllowsPath', () => {
	test.each(['/kiosk', '/kiosk/claim/abc', '/kiosk/exit', '/api/graphql', '/_app/remote/x'])(
		'opens %s',
		(path) => expect(kioskAllowsPath(path)).toBe(true)
	);
	test.each([
		'/',
		'/dashboard',
		'/dashboard/c1/documents',
		'/dashboard/c1/documents/guardian-sheet/s1',
		'/my-account',
		'/kiosks',
		'/mcp',
		'/login',
		'/auth/login-callback',
		'/calendar/token.ics'
	])('sends %s to the kiosk page', (path) => expect(kioskAllowsPath(path)).toBe(false));
});
