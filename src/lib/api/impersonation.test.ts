import { beforeEach, describe, expect, it, vi } from 'vitest';

const { goto, mutate } = vi.hoisted(() => ({
	goto: vi.fn(),
	mutate: {
		startImpersonation: vi.fn(async (): Promise<string | null> => null),
		stopImpersonation: vi.fn(async (): Promise<string | null> => null)
	}
}));
vi.mock('$app/navigation', () => ({ goto }));
vi.mock('$app/paths', () => ({ resolve: (path: string) => `/${path}` }));
vi.mock('#lib/api/rumbleClient/client', () => ({ client: { mutate } }));
vi.mock('svelte-sonner', () => ({ toast: { promise: vi.fn(), error: vi.fn() } }));

import { CombinedError } from '@urql/core';
import { logger } from '#lib/logger';
import {
	impersonationLanding,
	impersonationReturn,
	startImpersonation,
	stopImpersonation
} from './impersonation';

const location = (url = '/dashboard/conf-1/team/participants?filter=x#row') => {
	const parsed = new URL(url, 'https://delegator.test');
	return {
		assign: vi.fn(),
		pathname: parsed.pathname,
		search: parsed.search,
		hash: parsed.hash
	};
};

beforeEach(() => vi.clearAllMocks());

describe('impersonationLanding', () => {
	it('opens the conference the API answered', () => {
		expect(impersonationLanding('conf-1')).toBe('/dashboard/conf-1');
	});

	it('opens the dashboard without one', () => {
		expect(impersonationLanding(null)).toBe('/dashboard');
	});
});

describe('impersonationReturn', () => {
	it('returns to the remembered page', () => {
		expect(impersonationReturn('/en/dashboard/conf-1/team?x=1#y')).toBe(
			'/en/dashboard/conf-1/team?x=1#y'
		);
	});

	it('returns to the dashboard when nothing was remembered', () => {
		expect(impersonationReturn(null)).toBe('/dashboard');
	});
});

describe('startImpersonation', () => {
	it('sends the whole current URL and loads the answered conference as a new page', async () => {
		mutate.startImpersonation.mockResolvedValueOnce('conf-1');
		const here = location();
		await startImpersonation('target', here);
		expect(mutate.startImpersonation).toHaveBeenCalledWith({
			__args: {
				targetUserId: 'target',
				returnTo: '/dashboard/conf-1/team/participants?filter=x#row'
			}
		});
		expect(here.assign).toHaveBeenCalledWith('/dashboard/conf-1');
		// never client-side, where the open page would query again as the target
		expect(goto).not.toHaveBeenCalled();
	});

	it('loads the dashboard when the target takes no part in the conference', async () => {
		const here = location();
		await startImpersonation('target', here);
		expect(here.assign).toHaveBeenCalledWith('/dashboard');
	});

	it('stays on the page when the API refuses', async () => {
		mutate.startImpersonation.mockRejectedValueOnce(new Error('FORBIDDEN'));
		const here = location();
		await startImpersonation('target', here);
		expect(here.assign).not.toHaveBeenCalled();
	});

	it('warns about a refusal with a code and reports anything else (#734)', async () => {
		const warn = vi.spyOn(logger, 'warn').mockImplementation(() => {});
		const error = vi.spyOn(logger, 'error').mockImplementation(() => {});
		const refused = new CombinedError({
			graphQLErrors: [{ message: 'Refused', extensions: { code: 'CONFLICT' } }]
		});
		mutate.startImpersonation.mockRejectedValueOnce(refused);
		await startImpersonation('target', location());
		expect(warn).toHaveBeenCalledWith('Starting an impersonation was refused', refused);
		expect(error).not.toHaveBeenCalled();

		const broken = new Error('boom');
		mutate.startImpersonation.mockRejectedValueOnce(broken);
		await startImpersonation('target', location());
		expect(error).toHaveBeenCalledWith('Failed to start impersonation', broken);
		warn.mockRestore();
		error.mockRestore();
	});
});

describe('stopImpersonation', () => {
	it('loads the page the impersonation was started from as a new page', async () => {
		mutate.stopImpersonation.mockResolvedValueOnce('/dashboard/conf-1/team/participants?filter=x');
		const here = location();
		await stopImpersonation(here);
		expect(here.assign).toHaveBeenCalledWith('/dashboard/conf-1/team/participants?filter=x');
		expect(goto).not.toHaveBeenCalled();
	});

	it('loads the dashboard when nothing was remembered', async () => {
		for (const answer of [null, '']) {
			mutate.stopImpersonation.mockResolvedValueOnce(answer);
			const here = location();
			await stopImpersonation(here);
			expect(here.assign).toHaveBeenCalledWith('/dashboard');
		}
	});
});
