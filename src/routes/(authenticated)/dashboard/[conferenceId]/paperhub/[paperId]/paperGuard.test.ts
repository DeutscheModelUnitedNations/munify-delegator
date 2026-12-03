import { describe, expect, test, vi } from 'vitest';
import { CombinedError } from '@urql/core';
import { GraphQLError } from 'graphql';
import { isHttpError } from '@sveltejs/kit';
import { m } from '#lib/paraglide/messages';
import { assertPaperFound as guard } from './paperGuard';

const mocks = vi.hoisted(() => ({ paper: vi.fn() }));
vi.mock('#lib/api/rumbleClient/client', () => ({ client: { query: mocks } }));

const failedWith = (code: string) =>
	new CombinedError({ graphQLErrors: [new GraphQLError('refused', { extensions: { code } })] });

describe('assertPaperFound', () => {
	test('lets a readable paper through', async () => {
		mocks.paper.mockResolvedValueOnce({ type: 'POSITION_PAPER' });
		await expect(guard('p1')).resolves.toBeUndefined();
		expect(mocks.paper).toHaveBeenCalledWith({ __args: { id: 'p1' }, type: true });
	});

	test('answers a missing or unreadable paper with a 404', async () => {
		mocks.paper.mockRejectedValueOnce(failedWith('NOT_FOUND'));
		const thrown = await guard('gone').catch((error: unknown) => error);
		expect(isHttpError(thrown, 404)).toBe(true);
		expect(isHttpError(thrown) && thrown.body.message).toBe(m.paperNotFound());
	});

	test('leaves any other failure as it is', async () => {
		const failure = failedWith('FORBIDDEN');
		mocks.paper.mockRejectedValueOnce(failure);
		await expect(guard('p1')).rejects.toBe(failure);
	});
});
