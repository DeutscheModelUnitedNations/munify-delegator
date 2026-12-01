import { describe, expect, test } from 'vitest';
import { formatMoney } from './paymentFormat';

describe('formatMoney', () => {
	test('writes the amount as the locale does', () => {
		expect(formatMoney({ amount: 375, currency: 'EUR', locale: 'de' })).toBe('375,00\u00a0€');
		expect(formatMoney({ amount: 375, currency: 'EUR', locale: 'en' })).toBe('€375.00');
	});

	test('falls back to the code for a currency Intl does not know', () => {
		expect(formatMoney({ amount: 5, currency: 'X', locale: 'de' })).toBe('5.00 X');
	});
});
