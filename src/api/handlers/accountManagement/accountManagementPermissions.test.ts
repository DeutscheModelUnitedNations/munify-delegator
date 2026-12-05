import { describe, expect, test, vi } from 'vitest';

vi.mock('$app/env/private', () => ({
	DATABASE_URL: '',
	DATABASE_POOL_SIZE: 1,
	REDIS_URL: undefined
}));
vi.mock('#api/db/db', () => ({ db: {} }));
vi.mock('#api/rumble', () => ({ abilityBuilder: {} }));
// the rules and impersonation's rule reach the provider's setup; this only needs the caller
vi.mock('#api/services/authHelper/rules', () => ({}));
vi.mock('#api/services/authHelper/callerFacts', () => ({}));
vi.mock('#api/handlers/user/userPermissions', () => ({}));
const { inPersonCaller } = await import('./accountManagementPermissions');

const ada = { sub: 'ada' };

describe('inPersonCaller', () => {
	test('is the signed in caller acting for themselves', () => {
		expect(inPersonCaller({ oidc: { user: ada } })).toBe(ada);
	});

	test('is nobody while impersonating, through an AI assistant or signed out', () => {
		expect(inPersonCaller({ oidc: { user: ada, impersonator: { sub: 'care' } } })).toBeUndefined();
		expect(inPersonCaller({ oidc: { user: ada }, mcp: { conferenceId: 'c1' } })).toBeUndefined();
		expect(inPersonCaller({ oidc: {} })).toBeUndefined();
	});
});
