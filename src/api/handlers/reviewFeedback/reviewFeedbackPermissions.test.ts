import { describe, expect, it, vi } from 'vitest';

vi.mock('$app/env/private', () => ({
	DATABASE_URL: '',
	DATABASE_POOL_SIZE: 1,
	REDIS_URL: undefined
}));
vi.mock('#api/db/db', () => ({ db: {} }));
vi.mock('#api/services/oidc/OIDC', () => ({ OIDC: {} }));
vi.mock('#api/rumble', () => ({ abilityBuilder: {} }));

const { inPersonRater } = await import('./reviewFeedbackPermissions');

describe('inPersonRater', () => {
	it('lets the author rate in person only', () => {
		expect(inPersonRater({ oidc: {} })).toBe(true);
		expect(inPersonRater({ oidc: { impersonator: { sub: 'care' } } })).toBe(false);
		expect(inPersonRater({ oidc: {}, mcp: { conferenceId: 'c' } })).toBe(false);
	});
});
