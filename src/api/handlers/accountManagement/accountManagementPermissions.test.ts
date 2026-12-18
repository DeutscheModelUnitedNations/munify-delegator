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
let configured = true;
// the provider's refusal as `providerAccount` throws it; the module is mocked whole
const { GoneOrRefused } = vi.hoisted(() => ({
	GoneOrRefused: class extends Error {
		constructor(
			message: string,
			readonly gone = false
		) {
			super(message);
		}
	}
}));
let providerRoles: () => Promise<string[] | undefined> = async () => [];
vi.mock('#api/services/oidc/managementApi', () => ({
	managementApiConfigured: () => configured
}));
vi.mock('#api/services/oidc/providerAccount', () => ({
	ProviderAccountError: GoneOrRefused,
	providerSystemRoles: () => providerRoles()
}));
const { inPersonCaller, systemRolesAtProvider } = await import('./accountManagementPermissions');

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

describe('systemRolesAtProvider', () => {
	test('is held for an account the provider gives a system role', async () => {
		configured = true;
		providerRoles = async () => ['admin'];
		expect(await systemRolesAtProvider('ada')).toBe('held');
	});

	test('is none without a role, and where oidc-mock cannot tell (the stored roles decide)', async () => {
		configured = true;
		providerRoles = async () => [];
		expect(await systemRolesAtProvider('ada')).toBe('none');
		providerRoles = async () => undefined;
		expect(await systemRolesAtProvider('ada')).toBe('none');
	});

	test('is unknown when the provider cannot be asked', async () => {
		configured = true;
		providerRoles = async () => {
			throw new Error('down');
		};
		expect(await systemRolesAtProvider('ada')).toBe('unknown');
	});

	test('is none for an account the provider does not have: it holds no role there', async () => {
		configured = true;
		providerRoles = async () => {
			throw new GoneOrRefused('reading its roles: 404', true);
		};
		expect(await systemRolesAtProvider('ada')).toBe('none');
		providerRoles = async () => {
			throw new GoneOrRefused('reading its roles: 500');
		};
		expect(await systemRolesAtProvider('ada')).toBe('unknown');
	});

	test('is none without Management API credentials: nothing can be changed then', async () => {
		configured = false;
		providerRoles = async () => ['admin'];
		expect(await systemRolesAtProvider('ada')).toBe('none');
	});
});
