import { describe, expect, test } from 'vitest';
import {
	committeeRanking,
	countryOptions,
	partnerFor,
	rememberedPartner,
	rememberPartner,
	stripPosition
} from './comparison';

/** A storage over a map; `failing` throws on every call, as a private window may */
function storage({ failing = false }: { failing?: boolean } = {}) {
	const entries = new Map<string, string>();
	return {
		getItem: (key: string) => {
			if (failing) throw new Error('denied');
			return entries.get(key) ?? null;
		},
		setItem: (key: string, value: string) => {
			if (failing) throw new Error('denied');
			entries.set(key, value);
		}
	};
}

describe('stripPosition', () => {
	test.each([
		[{ rank: 1, count: 5 }, 1],
		[{ rank: 5, count: 5 }, 0],
		[{ rank: 3, count: 5 }, 0.5],
		[{ rank: 1, count: 1 }, 0.5]
	])('%j sits at %d', (standing, expected) => {
		expect(stripPosition(standing)).toBe(expected);
	});
});

describe('countryOptions', () => {
	test('lists countries by their name in the locale', () => {
		const german = countryOptions('de');
		expect(german.find(({ alpha3Code }) => alpha3Code === 'DEU')).toEqual({
			alpha3Code: 'DEU',
			alpha2Code: 'de',
			name: 'Deutschland'
		});
		expect(countryOptions('en').find(({ alpha3Code }) => alpha3Code === 'DEU')?.name).toBe(
			'Germany'
		);
		const names = german.map(({ name }) => name);
		expect(names).toEqual(names.toSorted(new Intl.Collator('de').compare));
	});

	test('leaves out dependent territories', () => {
		expect(countryOptions('de').some(({ alpha3Code }) => alpha3Code === 'ABW')).toBe(false);
	});
});

describe('rememberedPartner', () => {
	test('starts with Germany, or France for Germany itself', () => {
		expect(rememberedPartner({ own: 'KEN', storage: storage() })).toBe('DEU');
		expect(rememberedPartner({ own: 'DEU', storage: storage() })).toBe('FRA');
	});

	test('remembers the last pick, never the own country', () => {
		const remembered = storage();
		rememberPartner({ code: 'UGA', storage: remembered });
		expect(rememberedPartner({ own: 'KEN', storage: remembered })).toBe('UGA');
		expect(rememberedPartner({ own: 'UGA', storage: remembered })).toBe('DEU');
	});

	test('ignores an unknown stored code and storage that refuses', () => {
		const odd = storage();
		odd.setItem('countryComparison.partner', 'XXX');
		expect(rememberedPartner({ own: 'KEN', storage: odd })).toBe('DEU');
		const failing = storage({ failing: true });
		expect(() => rememberPartner({ code: 'UGA', storage: failing })).not.toThrow();
		expect(rememberedPartner({ own: 'KEN', storage: failing })).toBe('DEU');
	});
});

describe('partnerFor', () => {
	test('keeps a partner other than the own country', () => {
		expect(partnerFor({ own: 'KEN', picked: 'FRA' })).toBe('FRA');
	});

	test('replaces a partner that became the own country by the default', () => {
		expect(partnerFor({ own: 'FRA', picked: 'FRA' })).toBe('DEU');
		expect(partnerFor({ own: 'DEU', picked: 'DEU' })).toBe('FRA');
	});
});

describe('committeeRanking', () => {
	test('puts the highest value first and countries without a figure last', () => {
		const ranked = committeeRanking([
			{ alpha3Code: 'AAA', value: -1 },
			{ alpha3Code: 'BBB', value: null },
			{ alpha3Code: 'CCC', value: 1 },
			{ alpha3Code: 'DDD', value: 0 }
		]);
		expect(ranked.map(({ country }) => country.alpha3Code)).toEqual(['CCC', 'DDD', 'AAA', 'BBB']);
		expect(ranked.map(({ share }) => share)).toEqual([1, 0.525, 0.05, undefined]);
	});

	test('gives every bar full length when all values are equal', () => {
		const ranked = committeeRanking([
			{ alpha3Code: 'AAA', value: 2 },
			{ alpha3Code: 'BBB', value: 2 }
		]);
		expect(ranked.map(({ share }) => share)).toEqual([1, 1]);
	});
});
