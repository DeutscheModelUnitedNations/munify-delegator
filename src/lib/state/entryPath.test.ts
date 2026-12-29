import { beforeEach, describe, expect, test, vi } from 'vitest';

beforeEach(() => {
	vi.resetModules();
	history.replaceState(null, '', '/dashboard/mun/registration-mode');
});

describe('takeEntry', () => {
	test('says once that the app was entered at the page', async () => {
		const { takeEntry } = await import('./entryPath');
		expect(takeEntry('/dashboard/mun/registration-mode')).toBe(true);
		expect(takeEntry('/dashboard/mun/registration-mode')).toBe(false);
	});

	test('a page reached by a link inside the app is no entry', async () => {
		history.replaceState(null, '', '/dashboard/mun');
		const { takeEntry } = await import('./entryPath');
		history.pushState(null, '', '/dashboard/mun/registration-mode');
		expect(takeEntry('/dashboard/mun/registration-mode')).toBe(false);
	});
});
