// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { ApiContext } from '#api/rumble';

vi.mock('$app/env/private', () => ({ DATABASE_URL: '', DATABASE_POOL_SIZE: 1 }));
vi.mock('#api/rumble', () => ({ abilityBuilder: {} }));
vi.mock('#api/services/authHelper/callerFacts', () => ({ liveRule: () => undefined }));
vi.mock('#api/handlers/documentSignature/documentSignaturePermissions', () => ({
	caredForRows: () => undefined,
	ownRows: () => undefined
}));
const session: { found: unknown } = { found: undefined };
vi.mock('#api/db/db', () => ({
	db: { query: { kioskSession: { findFirst: async () => session.found } } }
}));
const caller: { id: string | undefined } = { id: 'care' };
vi.mock('#api/services/authHelper/utils', () => ({ callerAsThemselves: () => caller.id }));
const assertTeamPermission = vi.fn(async () => undefined);
const participants = new Map<string, string>();
vi.mock('#api/services/authHelper/rules', () => ({
	assertTeamPermission,
	isSystemAdmin: () => false,
	participantIdsOf: async () => participants
}));

const { assertCanEndKiosk, assertCanStartKiosk, assertKioskDevice, assertOpenKioskDevice } =
	await import('./kioskSessionPermissions');

// TYPE-SAFETY-EXCEPTION: only the context fields the checks read; the rest is never touched
const contextWith = (fields: Record<string, unknown>) =>
	({
		mustBeLoggedIn: () => undefined,
		mcp: undefined,
		kiosk: undefined,
		...fields
	}) as unknown as ApiContext;

const codeOf = async (promise: Promise<unknown>) =>
	promise.then(
		() => undefined,
		(error: { extensions?: { code?: string } }) => error.extensions?.code
	);

beforeEach(() => {
	caller.id = 'care';
	session.found = undefined;
	participants.clear();
	assertTeamPermission.mockClear();
});

describe('assertCanStartKiosk', () => {
	const start = (ctx: ApiContext) => assertCanStartKiosk({ ctx, conferenceId: 'c1', userId: 'u1' });

	test('lets participant care start one for a participant of the conference', async () => {
		participants.set('u1', 'p1');
		await expect(start(contextWith({}))).resolves.toEqual({
			callerId: 'care',
			participantId: 'p1'
		});
		expect(assertTeamPermission).toHaveBeenCalledWith(
			expect.objectContaining({ conferenceId: 'c1', permission: 'manageParticipants' })
		);
	});

	test('refuses an AI assistant, a kiosk device and someone impersonated', async () => {
		expect(await codeOf(start(contextWith({ mcp: {} })))).toBe('FORBIDDEN');
		expect(await codeOf(start(contextWith({ kiosk: { sessionId: 's' } })))).toBe('FORBIDDEN');
		caller.id = undefined;
		expect(await codeOf(start(contextWith({})))).toBe('FORBIDDEN');
		expect(assertTeamPermission).not.toHaveBeenCalled();
	});

	test('refuses somebody who takes no part in the conference', async () => {
		expect(await codeOf(start(contextWith({})))).toBe('INVALID_INPUT');
	});
});

describe('assertCanEndKiosk', () => {
	const end = (ctx: ApiContext) => assertCanEndKiosk({ ctx, sessionId: 's1' });

	test('lets participant care of the session’s conference end it', async () => {
		session.found = { id: 's1', participant: { conferenceId: 'c1' } };
		await expect(end(contextWith({}))).resolves.toBe('care');
		expect(assertTeamPermission).toHaveBeenCalledWith(
			expect.objectContaining({ conferenceId: 'c1', permission: 'manageParticipants' })
		);
	});

	test('answers NOT_FOUND for a session that does not exist', async () => {
		expect(await codeOf(end(contextWith({})))).toBe('NOT_FOUND');
	});

	test('refuses a kiosk device', async () => {
		expect(await codeOf(end(contextWith({ kiosk: { sessionId: 's1' } })))).toBe('FORBIDDEN');
	});
});

describe('a kiosk device', () => {
	test('is the session of the device asking, or refused', () => {
		const kiosk = { sessionId: 's1', state: 'OPEN' };
		expect(assertKioskDevice(contextWith({ kiosk }))).toBe(kiosk);
		expect(() => assertKioskDevice(contextWith({}))).toThrow();
		expect(assertOpenKioskDevice(contextWith({ kiosk }))).toBe(kiosk);
		expect(() =>
			assertOpenKioskDevice(contextWith({ kiosk: { ...kiosk, state: 'ENDED' } }))
		).toThrow();
	});
});
