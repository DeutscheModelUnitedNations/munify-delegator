// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RequestEvent } from '@sveltejs/kit';

const { oidc, managementApi, participant, waiting } = vi.hoisted(() => ({
	oidc: {
		startImpersonation: vi.fn(async () => {}),
		stopImpersonation: vi.fn(),
		core: { exchangeToken: vi.fn(async () => ({ access_token: 'access', id_token: 'id' })) }
	},
	managementApi: {
		configured: vi.fn(() => true),
		call: vi.fn(async () => Response.json({ subjectToken: 'subject' }))
	},
	participant: vi.fn(async (): Promise<{ id: string } | undefined> => undefined),
	waiting: vi.fn(async (): Promise<{ id: string } | undefined> => undefined)
}));

vi.mock('$app/env/private', () => ({ OIDC_RESOURCE: 'https://api.test' }));
vi.mock('#api/services/oidc/OIDC', () => ({
	OIDC: oidc,
	sessionCookieOptions: () => ({ path: '/', httpOnly: true, sameSite: 'lax', secure: true })
}));
vi.mock('#api/services/oidc/managementApi', () => ({
	managementApiConfigured: managementApi.configured,
	callManagementApi: managementApi.call,
	responseError: vi.fn(async () => new Error('refused'))
}));
vi.mock('#api/services/oidc/actorToken', () => ({
	actorAccessTokenOf: vi.fn(async () => 'actor')
}));
vi.mock('#api/db/db', () => ({
	db: {
		query: {
			conferenceParticipant: { findFirst: participant },
			waitingListEntry: { findFirst: waiting }
		}
	}
}));

import { startImpersonation, stopImpersonation } from './impersonation';
import { IMPERSONATION_RETURN_COOKIE } from './impersonationReturn';

function fakeEvent({ signedIn = true } = {}) {
	const values = new Map<string, string>();
	const cookies = {
		get: (name: string) => values.get(name),
		set: (name: string, value: string) => void values.set(name, value),
		delete: (name: string) => void values.delete(name)
	};
	// TYPE-SAFETY-EXCEPTION: a RequestEvent stand-in with just what these functions read
	const event = {
		url: new URL('https://delegator.test/dashboard'),
		cookies,
		locals: { oidc: signedIn ? {} : undefined }
	} as unknown as RequestEvent;
	return { event, values };
}

const start = (event: RequestEvent, returnTo?: string | null) =>
	startImpersonation({ event, actorId: 'actor', targetId: 'target', returnTo });

beforeEach(() => vi.clearAllMocks());

describe('startImpersonation', () => {
	it('opens the conference it was started in when the target takes part in it', async () => {
		participant.mockResolvedValueOnce({ id: 'p' });
		const { event } = fakeEvent();
		expect(await start(event, '/dashboard/conf-1/team/participants?x=1')).toBe('conf-1');
		expect(oidc.startImpersonation).toHaveBeenCalledWith(event, {
			access_token: 'access',
			id_token: 'id'
		});
		expect(participant).toHaveBeenCalledWith(
			expect.objectContaining({ where: { userId: 'target', conferenceId: 'conf-1' } })
		);
	});

	it('opens the conference for a target on its waiting list', async () => {
		waiting.mockResolvedValueOnce({ id: 'w' });
		const { event } = fakeEvent();
		expect(await start(event, '/en/dashboard/conf-1')).toBe('conf-1');
	});

	it('opens the dashboard when the target takes no part in that conference', async () => {
		const { event } = fakeEvent();
		expect(await start(event, '/dashboard/conf-1/team')).toBeNull();
	});

	it('opens the dashboard when started outside a conference, asking nothing', async () => {
		const { event } = fakeEvent();
		expect(await start(event, '/dashboard')).toBeNull();
		expect(await start(event, null)).toBeNull();
		expect(participant).not.toHaveBeenCalled();
	});

	it('remembers the page it was started from for the stop', async () => {
		const { event, values } = fakeEvent();
		await start(event, '/dashboard/conf-1/team?x=1#y');
		expect(values.has(IMPERSONATION_RETURN_COOKIE)).toBe(true);
		expect(stopImpersonation({ event, actorId: 'actor', targetId: 'target' })).toBe(
			'/dashboard/conf-1/team?x=1#y'
		);
		expect(oidc.stopImpersonation).toHaveBeenCalledWith(event);
		expect(values.has(IMPERSONATION_RETURN_COOKIE)).toBe(false);
	});

	it('refuses (FORBIDDEN) where the deployment is not set up for it', async () => {
		managementApi.configured.mockReturnValueOnce(false);
		const { event } = fakeEvent();
		await expect(start(event, '/dashboard')).rejects.toMatchObject({
			extensions: { code: 'FORBIDDEN' }
		});
		expect(oidc.startImpersonation).not.toHaveBeenCalled();
	});

	it('refuses (UNAUTHENTICATED) without a session', async () => {
		const { event } = fakeEvent({ signedIn: false });
		await expect(start(event, '/dashboard')).rejects.toMatchObject({
			extensions: { code: 'UNAUTHENTICATED' }
		});
	});

	it('answers CONFLICT and remembers nothing when the provider refuses', async () => {
		oidc.core.exchangeToken.mockRejectedValueOnce(new Error('invalid_grant'));
		const { event, values } = fakeEvent();
		await expect(start(event, '/dashboard/conf-1')).rejects.toMatchObject({
			extensions: { code: 'CONFLICT' }
		});
		expect(oidc.startImpersonation).not.toHaveBeenCalled();
		expect(values.size).toBe(0);
	});
});

describe('startImpersonation when the lookup fails', () => {
	it("leaves the actor's own session as it is", async () => {
		participant.mockRejectedValueOnce(new Error('connection lost'));
		const { event, values } = fakeEvent();
		await expect(start(event, '/dashboard/conf-1')).rejects.toThrow('connection lost');
		expect(oidc.startImpersonation).not.toHaveBeenCalled();
		expect(values.size).toBe(0);
	});
});

describe('stopImpersonation', () => {
	it('answers nothing outside an impersonation', () => {
		const { event } = fakeEvent();
		expect(stopImpersonation({ event, actorId: undefined, targetId: 'self' })).toBeNull();
	});
});
