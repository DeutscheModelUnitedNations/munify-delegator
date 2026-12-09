// @vitest-environment node
import { describe, expect, test, vi } from 'vitest';

vi.mock('$app/env/private', () => ({ CERTIFICATE_SECRET: 'a secret only the tests know' }));

const { hashPin, kioskToken, pinMatches, sessionIdOfToken } = await import('./kioskToken');

describe('a kiosk token', () => {
	test('names the session it was made for', () => {
		const token = kioskToken({ kind: 'device', sessionId: 'session123' });
		expect(sessionIdOfToken({ kind: 'device', token })).toBe('session123');
	});

	test('of one kind does not work as the other', () => {
		const claim = kioskToken({ kind: 'claim', sessionId: 'session123' });
		expect(sessionIdOfToken({ kind: 'device', token: claim })).toBeUndefined();
		const device = kioskToken({ kind: 'device', sessionId: 'session123' });
		expect(sessionIdOfToken({ kind: 'claim', token: device })).toBeUndefined();
	});

	test('is refused with a changed MAC or another session', () => {
		const token = kioskToken({ kind: 'device', sessionId: 'session123' });
		const last = token.at(-1) === 'A' ? 'B' : 'A';
		expect(sessionIdOfToken({ kind: 'device', token: token.slice(0, -1) + last })).toBeUndefined();
		const mac = token.slice(token.lastIndexOf('.'));
		expect(sessionIdOfToken({ kind: 'device', token: `session124${mac}` })).toBeUndefined();
	});

	test('is refused without a MAC', () => {
		expect(sessionIdOfToken({ kind: 'device', token: 'session123' })).toBeUndefined();
		expect(sessionIdOfToken({ kind: 'device', token: '.abc' })).toBeUndefined();
	});
});

describe('a kiosk PIN', () => {
	test('matches the PIN it was hashed from and no other', async () => {
		const stored = await hashPin('4711');
		expect(await pinMatches({ pin: '4711', stored })).toBe(true);
		expect(await pinMatches({ pin: '4712', stored })).toBe(false);
	});

	test('is salted, so the same PIN hashes differently', async () => {
		expect(await hashPin('4711')).not.toBe(await hashPin('4711'));
	});

	test('never matches a broken hash', async () => {
		expect(await pinMatches({ pin: '4711', stored: 'nonsense' })).toBe(false);
	});
});
