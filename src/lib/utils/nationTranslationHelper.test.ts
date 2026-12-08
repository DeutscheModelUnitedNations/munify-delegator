import { describe, expect, test, vi } from 'vitest';

vi.mock('#lib/paraglide/runtime', () => ({ locales: ['de', 'en'], getLocale: () => 'de' }));

const { getFullTranslatedCountryNameFromISO3Code } =
	await import('./nationTranslationHelper.svelte');

describe('getFullTranslatedCountryNameFromISO3Code', () => {
	test('uses the corrected German name of Eswatini, not "Swasiland"', () => {
		expect(getFullTranslatedCountryNameFromISO3Code('swz')).toBe('Eswatini');
	});
});
