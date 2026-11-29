import { describe, expect, test } from 'vitest';
import {
	INDICATOR_CATALOGUE,
	INDICATOR_GROUPS,
	indicatorsOfGroup,
	isIndicatorCode
} from './catalogue';
import { COUNTRY_INDICATOR_CODES } from './indicators';
import { INDICATOR_LABELS } from './indicatorLabels';

describe('the indicator catalogue', () => {
	test('lists every code once', () => {
		const codes = INDICATOR_CATALOGUE.map(({ code }) => code);
		expect(new Set(codes).size).toBe(codes.length);
	});

	test('has every figure card', () => {
		expect(COUNTRY_INDICATOR_CODES.every(isIndicatorCode)).toBe(true);
	});

	test('fills every topic group', () => {
		for (const group of INDICATOR_GROUPS)
			expect(indicatorsOfGroup(group).length).toBeGreaterThan(0);
	});

	test('names every indicator in the locale', () => {
		for (const { code } of INDICATOR_CATALOGUE) {
			expect(INDICATOR_LABELS[code].title()).not.toBe('');
			expect(INDICATOR_LABELS[code].desc()).not.toBe('');
		}
	});
});
