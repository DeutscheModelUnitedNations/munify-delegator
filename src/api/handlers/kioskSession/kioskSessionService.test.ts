// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { KIOSK_IDLE_MINUTES, KIOSK_PIN_ATTEMPTS } from '#lib/kiosk/kiosk';

vi.mock('$app/env/private', () => ({ CERTIFICATE_SECRET: 'a secret only the tests know' }));

/** A stand-in for the database: `findFirst` answers what a test sets, every update is noted. */
const found: { session: unknown } = { session: undefined };
const updates: Record<string, unknown>[] = [];
/** What the next updates answer through `returning`, in turn; an empty list when none is left. */
const returned: unknown[][] = [];
vi.mock('#api/db/db', () => ({
	db: {
		query: { kioskSession: { findFirst: async () => found.session } },
		update: () => ({
			set: (values: Record<string, unknown>) => {
				updates.push(values);
				return {
					where: () =>
						Object.assign(Promise.resolve(), { returning: async () => returned.shift() ?? [] })
				};
			}
		})
	}
}));
const published = vi.fn();
vi.mock('#api/pubsub', () => ({ kioskSessionPubsub: { updated: published, created: published } }));

const { claimOnDevice, kioskDeviceOf, leaveKiosk } = await import('./kioskSessionService');
const { hashPin, kioskToken, sessionIdOfToken } = await import('./kioskToken');

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000);
const participant = { userId: 'user1', conferenceId: 'conf1' };
const ended = (reason: string) => expect.objectContaining({ endedReason: reason });

beforeEach(() => {
	found.session = undefined;
	updates.length = 0;
	returned.length = 0;
	published.mockClear();
});

describe('kioskDeviceOf', () => {
	test('answers nothing for a session that does not exist', async () => {
		expect(await kioskDeviceOf('gone')).toBeUndefined();
	});

	test('answers an open session as the person and notes the device is in use', async () => {
		found.session = {
			participantId: 'p1',
			pinHash: 'hash',
			claimExpiresAt: new Date(),
			claimedAt: minutesAgo(5),
			lastSeenAt: minutesAgo(2),
			endedAt: null,
			participant
		};
		expect(await kioskDeviceOf('s1')).toMatchObject({
			state: 'OPEN',
			userId: 'user1',
			conferenceId: 'conf1',
			hasPin: true
		});
		expect(updates).toEqual([{ lastSeenAt: expect.any(Date) }]);
	});

	test('ends a session that went quiet for too long', async () => {
		found.session = {
			participantId: 'p1',
			pinHash: null,
			claimExpiresAt: minutesAgo(60),
			claimedAt: minutesAgo(60),
			lastSeenAt: minutesAgo(KIOSK_IDLE_MINUTES + 1),
			endedAt: null,
			participant
		};
		returned.push([{ id: 's1' }]);
		expect(await kioskDeviceOf('s1')).toMatchObject({ state: 'ENDED', hasPin: false });
		expect(updates).toEqual([ended('IDLE')]);
		expect(published).toHaveBeenCalledWith('s1');
	});

	test('takes a session no device opened as ended', async () => {
		found.session = {
			participantId: 'p1',
			pinHash: null,
			claimExpiresAt: minutesAgo(-5),
			claimedAt: null,
			lastSeenAt: null,
			endedAt: null,
			participant
		};
		expect((await kioskDeviceOf('s1'))?.state).toBe('ENDED');
		expect(updates).toEqual([]);
	});
});

describe('claimOnDevice', () => {
	const claimToken = kioskToken({ kind: 'claim', sessionId: 's1' });

	test('refuses a token that is not a claim link', async () => {
		const outcome = await claimOnDevice({
			claimToken: kioskToken({ kind: 'device', sessionId: 's1' }),
			deviceHasAccount: false,
			previousSessionId: undefined
		});
		expect(outcome).toEqual({ refused: 'INVALID' });
	});

	test('refuses a session without a PIN on a device with an account', async () => {
		found.session = { pinHash: null };
		expect(
			await claimOnDevice({ claimToken, deviceHasAccount: true, previousSessionId: undefined })
		).toEqual({ refused: 'NEEDS_PIN' });
	});

	test('refuses a link that was used or ran out', async () => {
		found.session = { pinHash: null };
		expect(
			await claimOnDevice({ claimToken, deviceHasAccount: false, previousSessionId: undefined })
		).toEqual({ refused: 'INVALID' });
	});

	test('opens the session and ends the one the device held before', async () => {
		found.session = { pinHash: 'hash' };
		returned.push([{ id: 's1', pinHash: 'hash' }], [{ id: 's0' }]);
		const outcome = await claimOnDevice({
			claimToken,
			deviceHasAccount: true,
			previousSessionId: 's0'
		});
		if (!('deviceToken' in outcome)) throw new Error('the claim was refused');
		expect(sessionIdOfToken({ kind: 'device', token: outcome.deviceToken })).toBe('s1');
		expect(updates).toEqual([
			expect.objectContaining({ claimedAt: expect.any(Date) }),
			ended('REPLACED')
		]);
	});
});

describe('leaveKiosk', () => {
	test('leaves a session without a PIN right away', async () => {
		returned.push([{ id: 's1' }]);
		expect(
			await leaveKiosk({ device: { sessionId: 's1', hasPin: false }, signOut: false })
		).toMatchObject({ left: true });
		expect(updates).toEqual([ended('STAFF')]);
	});

	test('counts a wrong PIN and stays', async () => {
		found.session = { pinHash: await hashPin('2468'), pinAttempts: 0 };
		returned.push([{ pinAttempts: 1 }]);
		expect(
			await leaveKiosk({ device: { sessionId: 's1', hasPin: true }, pin: '1111', signOut: false })
		).toEqual({ left: false, attemptsLeft: KIOSK_PIN_ATTEMPTS - 1 });
		expect(updates).toHaveLength(1);
	});

	test('ends the session after the last wrong PIN', async () => {
		found.session = { pinHash: await hashPin('2468'), pinAttempts: KIOSK_PIN_ATTEMPTS - 1 };
		returned.push([{ pinAttempts: KIOSK_PIN_ATTEMPTS }], [{ id: 's1' }]);
		expect(
			await leaveKiosk({ device: { sessionId: 's1', hasPin: true }, pin: '1111', signOut: false })
		).toEqual({ left: false, attemptsLeft: 0 });
		expect(updates.at(-1)).toEqual(ended('STAFF'));
	});

	test('takes no more PINs once they ran out', async () => {
		found.session = { pinHash: await hashPin('2468'), pinAttempts: KIOSK_PIN_ATTEMPTS };
		expect(
			await leaveKiosk({ device: { sessionId: 's1', hasPin: true }, pin: '2468', signOut: false })
		).toEqual({ left: false, attemptsLeft: 0 });
	});

	test('leaves with the right PIN, or by signing out without one', async () => {
		found.session = { pinHash: await hashPin('2468'), pinAttempts: 2 };
		returned.push([{ pinAttempts: 0 }], [{ id: 's1' }]);
		expect(
			await leaveKiosk({ device: { sessionId: 's1', hasPin: true }, pin: '2468', signOut: false })
		).toMatchObject({ left: true });
		returned.push([{ id: 's1' }]);
		expect(
			await leaveKiosk({ device: { sessionId: 's1', hasPin: true }, signOut: true })
		).toMatchObject({ left: true });
	});

	test('a session that is gone takes no PIN', async () => {
		expect(
			await leaveKiosk({ device: { sessionId: 's1', hasPin: true }, pin: '2468', signOut: false })
		).toEqual({ left: false, attemptsLeft: 0 });
	});
});
