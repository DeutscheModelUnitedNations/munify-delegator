import { describe, expect, it, vi } from 'vitest';

vi.mock('#api/services/oidc/OIDC', () => ({
	sessionCookieOptions: () => ({ path: '/', httpOnly: true, sameSite: 'lax', secure: true })
}));

import {
	IMPERSONATION_RETURN_COOKIE,
	conferenceIdInPath,
	forgetReturnPath,
	rememberReturnPath,
	takeReturnPath
} from './impersonationReturn';

const origin = 'https://delegator.test';

function cookieJar(initial: Record<string, string> = {}) {
	const values = new Map(Object.entries(initial));
	return {
		values,
		get: vi.fn((name: string) => values.get(name)),
		set: vi.fn((name: string, value: string) => void values.set(name, value)),
		delete: vi.fn((name: string) => void values.delete(name))
	};
}

const remembered = (path: string, { actor = 'actor', subject = 'target' } = {}) => {
	const cookies = cookieJar();
	rememberReturnPath({ cookies, origin, actor, subject, path });
	return cookies;
};

describe('rememberReturnPath and takeReturnPath', () => {
	it('returns the page with its query and hash to the impersonation it was stored for', () => {
		const cookies = remembered('/en/dashboard/conf-1/team/participants?filter=a%20b#row');
		expect(cookies.set).toHaveBeenCalledWith(
			IMPERSONATION_RETURN_COOKIE,
			expect.any(String),
			expect.objectContaining({ httpOnly: true, path: '/' })
		);
		expect(takeReturnPath({ cookies, origin, actor: 'actor', subject: 'target' })).toBe(
			'/en/dashboard/conf-1/team/participants?filter=a%20b#row'
		);
	});

	it('answers a page once', () => {
		const cookies = remembered('/dashboard/conf-1');
		takeReturnPath({ cookies, origin, actor: 'actor', subject: 'target' });
		expect(cookies.values.size).toBe(0);
		expect(takeReturnPath({ cookies, origin, actor: 'actor', subject: 'target' })).toBeNull();
	});

	it('answers nothing for another actor or another subject, and forgets the page', () => {
		for (const other of [
			{ actor: 'someone else', subject: 'target' },
			{ actor: 'actor', subject: 'someone else' },
			{ actor: undefined, subject: 'target' }
		]) {
			const cookies = remembered('/dashboard/conf-1');
			expect(takeReturnPath({ cookies, origin, ...other })).toBeNull();
			expect(cookies.values.size).toBe(0);
		}
	});

	it('never stores or answers a page on another site', () => {
		for (const path of ['https://evil.example/x', '//evil.example/x', '/\\evil.example', 'x']) {
			const cookies = remembered(path);
			expect(cookies.set, path).not.toHaveBeenCalled();
		}
		// A cookie the browser changed is checked again
		const cookies = cookieJar({
			[IMPERSONATION_RETURN_COOKIE]: JSON.stringify({
				actor: 'actor',
				subject: 'target',
				path: '//evil.example/x'
			})
		});
		expect(takeReturnPath({ cookies, origin, actor: 'actor', subject: 'target' })).toBeNull();
	});

	it('answers nothing for a cookie that is no stored page', () => {
		for (const raw of ['not json', '{"actor":"actor"}', '[]']) {
			const cookies = cookieJar({ [IMPERSONATION_RETURN_COOKIE]: raw });
			expect(
				takeReturnPath({ cookies, origin, actor: 'actor', subject: 'target' }),
				raw
			).toBeNull();
		}
	});

	it('forgets an earlier page instead of storing one that is missing or too long', () => {
		for (const path of [null, undefined, `/dashboard?${'x'.repeat(4000)}`]) {
			const cookies = cookieJar({ [IMPERSONATION_RETURN_COOKIE]: 'earlier' });
			rememberReturnPath({ cookies, origin, actor: 'actor', subject: 'target', path });
			expect(cookies.set).not.toHaveBeenCalled();
			expect(cookies.values.size).toBe(0);
		}
	});
});

describe('forgetReturnPath', () => {
	it('deletes a remembered page', () => {
		const cookies = remembered('/dashboard/conf-1');
		forgetReturnPath(cookies);
		expect(cookies.delete).toHaveBeenCalledWith(IMPERSONATION_RETURN_COOKIE, { path: '/' });
	});

	it('writes no cookie when none is there', () => {
		const cookies = cookieJar();
		forgetReturnPath(cookies);
		expect(cookies.delete).not.toHaveBeenCalled();
	});
});

describe('conferenceIdInPath', () => {
	it('finds the conference of any page inside it, in every locale', () => {
		expect(conferenceIdInPath({ path: '/dashboard/conf-1', origin })).toBe('conf-1');
		expect(conferenceIdInPath({ path: '/dashboard/conf-1/team/participants?x=1#y', origin })).toBe(
			'conf-1'
		);
		expect(conferenceIdInPath({ path: '/en/dashboard/conf-1/paperhub/p', origin })).toBe('conf-1');
	});

	it('finds none behind a broken escape, rather than throwing', () => {
		for (const path of ['/dashboard/%', '/dashboard/%E0%A4%A', '/dashboard/%FF/team']) {
			expect(conferenceIdInPath({ path, origin }), path).toBeNull();
		}
		expect(conferenceIdInPath({ path: '/dashboard/conf%2D1', origin })).toBe('conf-1');
	});

	it('finds none outside a conference', () => {
		for (const path of [
			'/dashboard',
			'/dashboard/',
			'/my-account',
			'/',
			null,
			'//evil.example/dashboard/x'
		]) {
			expect(conferenceIdInPath({ path, origin }), String(path)).toBeNull();
		}
	});
});
