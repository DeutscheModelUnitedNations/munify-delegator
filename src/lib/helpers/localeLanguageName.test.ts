import { describe, expect, it } from 'vitest';
import { localeLanguageName } from './localeLanguageName';

describe('localeLanguageName', () => {
	it('names a plain locale', () => {
		expect(localeLanguageName({ locale: 'de', inLocale: 'en' })).toBe('German');
		expect(localeLanguageName({ locale: 'en-US', inLocale: 'en' })).toBe('American English');
	});

	it('drops Unicode extensions an identity provider sent along', () => {
		expect(localeLanguageName({ locale: 'de-u-rg-dezzzz', inLocale: 'en' })).toBe('German');
	});

	it('shows a tag it cannot name as stored', () => {
		expect(localeLanguageName({ locale: 'de_DE', inLocale: 'en' })).toBe('de_DE');
		expect(localeLanguageName({ locale: '', inLocale: 'en' })).toBe('');
	});
});
