import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { ApiContext } from '#api/rumble';

vi.mock('$app/env/private', () => ({
	DATABASE_URL: '',
	DATABASE_POOL_SIZE: 1,
	REDIS_URL: undefined
}));

type Sheet = { participantId: string; participant: { conferenceId: string; userId: string } };
const state = vi.hoisted(() => ({
	sheet: undefined as Sheet | undefined,
	team: false,
	supervised: [] as { participantId: string }[],
	themselves: true
}));

vi.mock('#api/db/db', () => ({
	db: { query: { guardianSheet: { findFirst: async () => state.sheet } } }
}));
vi.mock('#api/rumble', () => ({ abilityBuilder: {} }));
vi.mock('#api/services/authHelper/callerFacts', () => ({
	callerFacts: async () => ({ supervised: state.supervised })
}));
vi.mock('#api/services/authHelper/rules', () => ({
	hasTeamPermission: async () => state.team
}));
vi.mock('#api/services/authHelper/utils', () => ({
	callerAsThemselves: () => (state.themselves ? { sub: 'caller' } : null)
}));

const { assertCanDownloadGuardianSheet } = await import('./documentSignaturePermissions');

function contextOf({ mcp = false }: { mcp?: boolean } = {}) {
	// TYPE-SAFETY-EXCEPTION: only what the check reads of the request context
	return {
		mustBeLoggedIn: () => ({ sub: 'caller' }),
		mcp: mcp ? { conferenceId: 'c1' } : undefined
	} as unknown as ApiContext;
}

const download = (ctx = contextOf()) =>
	assertCanDownloadGuardianSheet({ ctx, conferenceId: 'c1', sheetId: 's1' });

const sheetOf = (userId: string, conferenceId = 'c1'): Sheet => ({
	participantId: 'p1',
	participant: { conferenceId, userId }
});

beforeEach(() => {
	state.sheet = sheetOf('student');
	state.team = false;
	state.supervised = [];
	state.themselves = true;
});

describe('assertCanDownloadGuardianSheet', () => {
	test('the person downloads their own sheet, as the team while impersonated', async () => {
		state.sheet = sheetOf('caller');
		await expect(download()).resolves.toBe('OWN');
		state.themselves = false;
		await expect(download()).resolves.toBe('TEAM');
	});

	test('participant care downloads any sheet of the conference without fixing it', async () => {
		state.team = true;
		await expect(download()).resolves.toBe('TEAM');
	});

	test('a supervisor downloads their students’ sheets, as the team while impersonating', async () => {
		state.supervised = [{ participantId: 'p1' }];
		await expect(download()).resolves.toBe('SUPERVISOR');
		state.themselves = false;
		await expect(download()).resolves.toBe('TEAM');
	});

	test('nobody else, no AI assistant, no other conference and no missing sheet', async () => {
		state.supervised = [{ participantId: 'p2' }];
		await expect(download()).rejects.toThrow();
		state.sheet = sheetOf('caller');
		await expect(download(contextOf({ mcp: true }))).rejects.toThrow();
		state.sheet = sheetOf('caller', 'c2');
		await expect(download()).rejects.toThrow();
		state.sheet = undefined;
		await expect(download()).rejects.toThrow();
	});
});
