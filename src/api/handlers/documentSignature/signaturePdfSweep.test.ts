import { afterEach, describe, expect, it, vi } from 'vitest';
import { logger } from '#lib/logger';

const render = vi.fn();
let shuttingDown = false;
vi.mock('./documentSignatureService', () => ({ renderMissingSignaturePdfs: render }));
vi.mock('$app/env/private', () => ({
	APP_URL: 'https://app.test',
	LOG_LEVEL: 'silent',
	NODE_ENV: 'test'
}));
vi.mock('#api/services/shutdown', () => ({
	beforeShutdown: vi.fn(),
	isShuttingDown: () => shuttingDown
}));

const { startSignaturePdfSweep } = await import('./signaturePdfSweep');

const FIVE_MINUTES = 5 * 60_000;

describe('startSignaturePdfSweep', () => {
	afterEach(() => {
		vi.useRealTimers();
		vi.restoreAllMocks();
	});

	it('renders the missing PDFs every few minutes, until the server shuts down', async () => {
		vi.useFakeTimers();
		const info = vi.spyOn(logger, 'info');
		const error = vi.spyOn(logger, 'error');
		startSignaturePdfSweep();
		startSignaturePdfSweep();

		render.mockResolvedValueOnce({ rendered: 2, failed: 0 });
		await vi.advanceTimersByTimeAsync(FIVE_MINUTES);
		expect(render).toHaveBeenCalledTimes(1);
		expect(render).toHaveBeenCalledWith({ origin: 'https://app.test' });
		expect(info).toHaveBeenCalledWith('Rendered missing signature PDFs', {
			rendered: 2,
			failed: 0
		});

		render.mockResolvedValueOnce({ rendered: 0, failed: 0 });
		await vi.advanceTimersByTimeAsync(FIVE_MINUTES);
		expect(info).toHaveBeenCalledTimes(1);

		render.mockRejectedValueOnce(new Error('bucket away'));
		await vi.advanceTimersByTimeAsync(FIVE_MINUTES);
		expect(error).toHaveBeenCalledWith(
			'Rendering missing signature PDFs failed',
			expect.any(Error)
		);

		shuttingDown = true;
		await vi.advanceTimersByTimeAsync(FIVE_MINUTES);
		expect(render).toHaveBeenCalledTimes(3);
	});
});
