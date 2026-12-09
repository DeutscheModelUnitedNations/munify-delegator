import { describe, expect, it, vi } from 'vitest';
import { isHttpError } from '@sveltejs/kit';
import { logger } from '#lib/logger';

vi.mock('#api/services/redisClient', () => ({ redisClient: () => ({}) }));

const { renderedPdfResponse } = await import('./downloadRenders');

const renders = () => {
	const release = vi.fn();
	return { release, renders: { take: vi.fn(async () => release) } };
};

const statusOf = async (promise: Promise<unknown>) => {
	try {
		await promise;
	} catch (failure) {
		if (isHttpError(failure)) return failure.status;
		throw failure;
	}
	return 200;
};

describe('renderedPdfResponse', () => {
	it('answers the PDF and gives its slot back', async () => {
		const { release, renders: limits } = renders();
		const response = await renderedPdfResponse({
			renders: limits,
			userId: 'u',
			about: {},
			render: async () => ({ bytes: new Uint8Array([1, 2]), fileName: 'a.pdf' })
		});
		expect(response.headers.get('content-type')).toBe('application/pdf');
		expect(limits.take).toHaveBeenCalledWith('u');
		expect(release).toHaveBeenCalledOnce();
	});

	it('answers 404 for nothing to render, 500 for a failed render, reported', async () => {
		const error = vi.spyOn(logger, 'error').mockImplementation(() => {});
		const { release, renders: limits } = renders();
		const nothing = renderedPdfResponse({
			renders: limits,
			userId: 'u',
			about: {},
			render: async () => null
		});
		expect(await statusOf(nothing)).toBe(404);
		const failed = renderedPdfResponse({
			renders: limits,
			userId: 'u',
			about: { sheetId: 's' },
			render: async () => {
				throw new Error('typst');
			}
		});
		expect(await statusOf(failed)).toBe(500);
		expect(error).toHaveBeenCalledWith(
			'Rendering a PDF for download failed',
			expect.objectContaining({ sheetId: 's' })
		);
		expect(release).toHaveBeenCalledTimes(2);
	});
});
