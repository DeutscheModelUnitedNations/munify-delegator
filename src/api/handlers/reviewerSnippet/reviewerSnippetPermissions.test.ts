/**
 * Which snippets an AI assistant reaches: only its person's own that they let AI assistants read,
 * and only in a conference where they review papers. Everybody else's rule is the owner rule.
 */
import { describe, expect, test, vi } from 'vitest';
import type { Context } from '#api/context';
import type { CallerFacts } from '#api/services/authHelper/callerFacts';

vi.mock('$app/env/private', () => ({
	DATABASE_URL: '',
	DATABASE_POOL_SIZE: 1,
	REDIS_URL: undefined
}));
vi.mock('#api/db/db', () => ({ db: {} }));
vi.mock('#api/services/oidc/OIDC', () => ({ OIDC: {} }));
vi.mock('#api/rumble', () => ({ abilityBuilder: {} }));

const { NO_CALLER_FACTS } = await import('#api/services/authHelper/callerFacts');
const { NOTHING } = await import('#api/services/authHelper/rules');
const { assistantSnippets } = await import('./reviewerSnippetPermissions');

function contextOf(mcp: Context['mcp']) {
	const ctx: Pick<Context, 'hasRole' | 'oidc' | 'mcp'> = {
		mcp,
		hasRole: () => false,
		oidc: {
			user: { sub: 'me', email: 'me@example.org', OIDCRoleNames: [], hasRole: () => false },
			claims: {},
			impersonator: undefined
		}
	};
	// TYPE-SAFETY-EXCEPTION: the rule reads only who the caller is and whether it is an assistant.
	return ctx as Context;
}

const assistant = contextOf({ isAdmin: false, conferenceId: 'c1' });
const factsWith = (team: CallerFacts['team']): CallerFacts => ({ ...NO_CALLER_FACTS, team });

describe('assistantSnippets', () => {
	test('reaches the own snippets the person lets AI assistants read, where they review papers', () => {
		const facts = factsWith([{ conferenceId: 'c1', roles: ['REVIEWER'] }]);
		expect(assistantSnippets({ ctx: assistant, facts })).toEqual({
			userId: 'me',
			aiReadable: true
		});
	});

	test('reaches none where the person does not review papers', () => {
		const facts = factsWith([{ conferenceId: 'c1', roles: ['MEMBER'] }]);
		expect(assistantSnippets({ ctx: assistant, facts })).toBe(NOTHING);
	});

	test('is no rule for the person themselves, who has the owner rule', () => {
		const facts = factsWith([{ conferenceId: 'c1', roles: ['REVIEWER'] }]);
		expect(assistantSnippets({ ctx: contextOf(undefined), facts })).toBeUndefined();
	});
});
