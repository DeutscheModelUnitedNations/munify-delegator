import { describe, expect, test, vi } from 'vitest';
import { logger } from '#lib/logger';
import { printPage } from './printPage';

describe('printPage', () => {
	test('opens the print dialog', () => {
		const print = vi.fn();
		expect(printPage(print)).toBe(true);
		expect(print).toHaveBeenCalledOnce();
	});

	test('answers false, with a warning, where the browser cannot print (#719)', () => {
		const warn = vi.spyOn(logger, 'warn').mockImplementation(() => {});
		const error = new TypeError(
			"undefined is not an object (evaluating 'window.webkit.messageHandlers.print.postMessage')"
		);
		expect(
			printPage(() => {
				throw error;
			})
		).toBe(false);
		expect(warn).toHaveBeenCalledWith('The browser could not print', error);
		warn.mockRestore();
	});
});
