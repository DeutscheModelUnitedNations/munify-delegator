import { describe, expect, test, vi } from 'vitest';
import { GraphQLError } from 'graphql';

vi.mock('#api/db/db', () => ({ db: {} }));
vi.mock('#api/rumble', () => ({ abilityBuilder: {} }));
const { assertOwnAiAssistantConferences, canSwitchMcp } =
	await import('./mcpAuditEntryPermissions');

type Ctx = Parameters<typeof assertOwnAiAssistantConferences>[0];

/** A signed-in caller with `roles`, in the app or through an assistant (`mcp`). */
function caller({ roles = [], mcp = false }: { roles?: string[]; mcp?: boolean } = {}) {
	return {
		mcp: mcp ? { clientId: 'assistant' } : undefined,
		oidc: { user: { sub: 'someone' } },
		hasRole: (role: string) => roles.includes(role),
		mustBeLoggedIn: () => ({ sub: 'someone' })
	} as unknown as Ctx;
}

describe('canSwitchMcp', () => {
	test('lets project management switch', () => {
		expect(canSwitchMcp({ isAdmin: false, teamRoles: ['PROJECT_MANAGEMENT'] })).toBe(true);
	});

	test('keeps every other team role to reading', () => {
		expect(canSwitchMcp({ isAdmin: false, teamRoles: ['CONTENT_LEAD', 'PARTICIPANT_CARE'] })).toBe(
			false
		);
		expect(canSwitchMcp({ isAdmin: false, teamRoles: [] })).toBe(false);
	});

	test('lets a system admin switch, on the team or not', () => {
		expect(canSwitchMcp({ isAdmin: true, teamRoles: [] })).toBe(true);
		expect(canSwitchMcp({ isAdmin: true, teamRoles: ['MEMBER'] })).toBe(true);
	});
});

describe('assertOwnAiAssistantConferences', () => {
	test('answers whose list it is and whether they see every conference', () => {
		expect(assertOwnAiAssistantConferences(caller())).toEqual({
			userId: 'someone',
			isAdmin: false
		});
		expect(assertOwnAiAssistantConferences(caller({ roles: ['admin'] }))).toEqual({
			userId: 'someone',
			isAdmin: true
		});
	});

	test('refuses an AI assistant', () => {
		let code: unknown;
		try {
			assertOwnAiAssistantConferences(caller({ mcp: true }));
		} catch (error) {
			code = (error as GraphQLError).extensions.code;
		}
		expect(code).toBe('FORBIDDEN');
	});
});
