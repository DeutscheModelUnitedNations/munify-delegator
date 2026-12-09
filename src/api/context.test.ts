import { describe, expect, test, vi } from 'vitest';
import type { OIDCSession } from '@m1212e/sveltekit-oidc';

vi.mock('$app/env/private', () => ({ OIDC_ROLE_CLAIM: 'roles', OIDC_ROLE_MAP: undefined }));

const { effectiveRoles, requestIdentity, rolesOfSession, sessionClaims, sessionUser } =
	await import('./context');

function session(sub: string, roles: unknown, impersonator?: OIDCSession): OIDCSession {
	return {
		user: { sub, iss: 'https://idp.example' },
		accessTokenClaims: { sub, roles },
		idTokenClaims: undefined,
		actors: impersonator ? [{ sub: impersonator.user.sub }] : [],
		tokens: {},
		impersonator
	};
}

describe('rolesOfSession', () => {
	test('reads the known system roles from the claim', () => {
		expect(rolesOfSession(session('a', ['admin', 'unknown']))).toEqual(['admin']);
		expect(rolesOfSession(undefined)).toEqual([]);
	});
});

describe('effectiveRoles', () => {
	test('is the session’s own roles without an impersonation', () => {
		expect(effectiveRoles(session('a', ['admin', 'member']))).toEqual(['admin', 'member']);
	});

	test('never lends the impersonated user’s roles to the impersonator', () => {
		const careMember = session('care', ['member']);
		expect(effectiveRoles(session('target-admin', ['admin', 'member'], careMember))).toEqual([
			'member'
		]);
	});

	test('never keeps the impersonator’s roles for the impersonated user', () => {
		const admin = session('admin', ['admin']);
		expect(effectiveRoles(session('participant', [], admin))).toEqual([]);
	});
});

describe('sessionUser', () => {
	test('is nobody without a session', () => {
		expect(sessionUser({ locals: {}, OIDCRoleNames: [] })).toBeUndefined();
	});

	test("is the session's user with its roles", () => {
		const user = sessionUser({
			locals: { oidc: session('a', ['admin']) },
			OIDCRoleNames: ['admin']
		});
		expect(user).toMatchObject({ sub: 'a', email: undefined, OIDCRoleNames: ['admin'] });
		expect(user?.hasRole('admin')).toBe(true);
		expect(user?.hasRole('member')).toBe(false);
	});

	test("takes the impersonated user's identity from their row, keeping the token's sub", () => {
		const user = sessionUser({
			locals: {
				oidc: session('target', [], session('care', ['member'])),
				impersonatedIdentity: { email: 'target@example.org', given_name: 'T', family_name: 'U' }
			},
			OIDCRoleNames: []
		});
		expect(user).toMatchObject({ sub: 'target', email: 'target@example.org', given_name: 'T' });
	});

	test('ignores a loaded identity while nobody is impersonated', () => {
		const user = sessionUser({
			locals: {
				oidc: session('a', []),
				impersonatedIdentity: { email: 'other@example.org', given_name: 'O', family_name: 'P' }
			},
			OIDCRoleNames: []
		});
		expect(user?.email).toBeUndefined();
		expect(user).not.toHaveProperty('given_name');
	});
});

describe('sessionClaims', () => {
	test('merges both tokens, the access token winning', () => {
		const own = session('a', ['admin']);
		expect(
			sessionClaims({ ...own, idTokenClaims: { sub: 'a', roles: 'id', name: 'Ada' } })
		).toEqual({ sub: 'a', roles: ['admin'], name: 'Ada' });
	});

	test('is empty without a session', () => {
		expect(sessionClaims(undefined)).toEqual({});
	});
});

describe('requestIdentity', () => {
	test('grants the link role only to the linked CHASE, never to a session', () => {
		expect(requestIdentity({ oidc: session('a', ['admin', 'chase']) }).OIDCRoleNames).toEqual([
			'admin'
		]);
		expect(requestIdentity({ linkCaller: true }).OIDCRoleNames).toEqual(['chase']);
		expect(requestIdentity({ linkCaller: false }).OIDCRoleNames).toEqual([]);
	});

	test('is the session for a signed-in request', () => {
		const identity = requestIdentity({ oidc: session('a', ['admin']) });
		expect(identity.mcp).toBeUndefined();
		expect(identity.OIDCRoleNames).toEqual(['admin']);
		expect(identity.user?.sub).toBe('a');
	});

	test('is the assistant’s account over MCP, without any system role', () => {
		const identity = requestIdentity({
			// A session in the same request must not lend the assistant its roles
			oidc: session('someone-else', ['admin']),
			mcp: { userId: 'u1', isAdmin: true, conferenceId: 'c1' }
		});
		expect(identity.session).toBeUndefined();
		expect(identity.OIDCRoleNames).toEqual([]);
		expect(identity.user?.sub).toBe('u1');
		expect(identity.user?.hasRole('admin')).toBe(false);
		expect(identity.mcp).toEqual({ isAdmin: true, conferenceId: 'c1' });
	});

	test('is the person a kiosk device was handed to, never the account signed in on it', () => {
		const device = {
			sessionId: 'k1',
			state: 'OPEN' as const,
			userId: 'participant',
			conferenceId: 'c1',
			participantId: 'p1',
			hasPin: true,
			lastSeenAt: null
		};
		const identity = requestIdentity({ oidc: session('team-member', ['admin']), kiosk: device });
		expect(identity.session).toBeUndefined();
		expect(identity.OIDCRoleNames).toEqual([]);
		expect(identity.user?.sub).toBe('participant');
		expect(identity.user?.hasRole('admin')).toBe(false);
		expect(identity.kiosk).toBe(device);
	});

	test('is nobody once the kiosk session ended, still never the account on the device', () => {
		const identity = requestIdentity({
			oidc: session('team-member', ['admin']),
			kiosk: {
				sessionId: 'k1',
				state: 'ENDED',
				userId: 'participant',
				conferenceId: 'c1',
				participantId: 'p1',
				hasPin: true,
				lastSeenAt: null
			}
		});
		expect(identity.user).toBeUndefined();
		expect(identity.OIDCRoleNames).toEqual([]);
	});

	test("is a calendar link's owner, without any system role and before any session", () => {
		const identity = requestIdentity({
			oidc: session('someone-else', ['admin']),
			calendarFeedUserId: 'u2'
		});
		expect(identity.session).toBeUndefined();
		expect(identity.mcp).toBeUndefined();
		expect(identity.OIDCRoleNames).toEqual([]);
		expect(identity.user?.sub).toBe('u2');
		expect(identity.user?.hasRole('admin')).toBe(false);
	});
});
