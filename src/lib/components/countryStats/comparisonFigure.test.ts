import { describe, expect, test } from 'vitest';
import { comparedValue } from './comparisonFigure';

/** Intl separates number and unit with a no-break space; compare with plain ones. */
const plain = (text: string) => text.replace(/\s/g, ' ');

describe('comparedValue', () => {
	test('formats the value by its indicator and names the year', () => {
		expect(
			plain(
				comparedValue({ indicator: 'SP.URB.TOTL.IN.ZS', value: 32.2, year: 2025, locale: 'de' })
			)
		).toBe('32,2 % (2025)');
	});

	test('leaves out an unknown year', () => {
		expect(
			comparedValue({ indicator: 'GOV_WGI_RL.EST', value: -0.47, year: null, locale: 'en' })
		).toBe('-0.47');
	});

	test('says when there is no current figure', () => {
		expect(comparedValue({ indicator: 'SI.POV.GINI', value: null, year: null, locale: 'de' })).toBe(
			'keine aktuellen Daten'
		);
	});
});
