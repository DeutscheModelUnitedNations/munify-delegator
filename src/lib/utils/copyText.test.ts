import { afterEach, describe, expect, test, vi } from 'vitest';

const toastMock = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock('svelte-sonner', () => ({ toast: toastMock }));

const { copyText } = await import('./copyText');
const { m } = await import('#lib/paraglide/messages');

function stubClipboard(writeText: (text: string) => Promise<void>) {
	Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
}

describe('copyText', () => {
	afterEach(() => {
		vi.clearAllMocks();
	});

	test('copies and toasts the success message', async () => {
		const writeText = vi.fn(() => Promise.resolve());
		stubClipboard(writeText);
		expect(await copyText({ text: 'ABC', success: 'done' })).toBe(true);
		expect(writeText).toHaveBeenCalledWith('ABC');
		expect(toastMock.success).toHaveBeenCalledWith('done');
		expect(toastMock.error).not.toHaveBeenCalled();
	});

	test('toasts the generic failure when the browser refuses', async () => {
		stubClipboard(() => Promise.reject(new Error('denied')));
		expect(await copyText({ text: 'ABC', success: 'done' })).toBe(false);
		expect(toastMock.error).toHaveBeenCalledWith(m.copyFailed());
		expect(toastMock.success).not.toHaveBeenCalled();
	});

	test('toasts the caller’s failure message', async () => {
		stubClipboard(() => Promise.reject(new Error('denied')));
		await copyText({ text: 'ABC', success: 'done', failure: 'select it yourself' });
		expect(toastMock.error).toHaveBeenCalledWith('select it yourself');
	});
});
