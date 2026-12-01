import { describe, expect, test, vi } from 'vitest';
import type { ApiContext } from '#api/rumble';

// The rules module reaches the database; the check needs only these two.
vi.mock('#api/services/authHelper/rules', () => ({
	isSystemAdmin: (ctx: { hasRole: (role: string) => boolean }) => ctx.hasRole('admin')
}));
vi.mock('#api/services/authHelper/utils', () => ({
	callerUserId: (ctx: { mcp?: unknown; oidc: { user?: { sub: string } } }) =>
		ctx.mcp ? undefined : ctx.oidc.user?.sub
}));

const { assertCanExportPersonalData } = await import('./personalDataExportPermissions');

/** A caller with only what the check reads. */
function ctxOf({
	sub = 'admin',
	roles = ['admin'],
	impersonator,
	mcp
}: {
	sub?: string;
	roles?: string[];
	impersonator?: string;
	mcp?: boolean;
}) {
	// TYPE-SAFETY-EXCEPTION: a stand-in context with only the fields the check reads, as the other
	// permission tests build theirs.
	return {
		mustBeLoggedIn: () => ({ sub }),
		hasRole: (role: string) => roles.includes(role),
		oidc: { user: { sub }, impersonator: impersonator ? { sub: impersonator } : undefined },
		mcp: mcp ? { isAdmin: true, conferenceId: 'c1' } : undefined
	} as unknown as ApiContext;
}

describe('assertCanExportPersonalData', () => {
	test('lets a system admin in', () => {
		expect(assertCanExportPersonalData(ctxOf({}))).toEqual({ callerId: 'admin' });
	});

	test('refuses everybody else', () => {
		expect(() => assertCanExportPersonalData(ctxOf({ roles: [] }))).toThrow();
		expect(() => assertCanExportPersonalData(ctxOf({ roles: ['member'] }))).toThrow();
	});

	test('refuses an admin impersonating somebody and an AI assistant', () => {
		expect(() => assertCanExportPersonalData(ctxOf({ impersonator: 'other-admin' }))).toThrow();
		expect(() => assertCanExportPersonalData(ctxOf({ mcp: true }))).toThrow();
	});
});
