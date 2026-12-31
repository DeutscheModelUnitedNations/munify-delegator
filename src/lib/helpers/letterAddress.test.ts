import { describe, expect, test } from 'vitest';
import {
	addressProblem,
	customAddressLines,
	customAddressSchema,
	effectiveAddressSource
} from './letterAddress';

describe('effectiveAddressSource', () => {
	test('typed lines always count', () => {
		for (const kind of ['INVITATION', 'EXEMPTION_REQUEST'] as const) {
			expect(effectiveAddressSource({ kind, source: 'CUSTOM', fallback: 'PERSONAL' })).toBe(
				'CUSTOM'
			);
		}
	});

	test("an exemption request goes to the school's head, other letters never do", () => {
		expect(
			effectiveAddressSource({
				kind: 'EXEMPTION_REQUEST',
				source: 'PERSONAL',
				fallback: 'PERSONAL'
			})
		).toBe('SCHOOL_HEAD');
		expect(
			effectiveAddressSource({ kind: 'INVITATION', source: 'SCHOOL_HEAD', fallback: 'SCHOOL' })
		).toBe('SCHOOL');
		expect(
			effectiveAddressSource({
				kind: 'REGISTRATION_CONFIRMATION',
				source: 'PERSONAL',
				fallback: 'SCHOOL'
			})
		).toBe('PERSONAL');
	});
});

describe('customAddressLines', () => {
	test('trims and drops empty lines', () => {
		expect(customAddressLines(['  Frau Dr. Müller ', '', 'Schulleitung', '   '])).toEqual([
			'Frau Dr. Müller',
			'Schulleitung'
		]);
	});
});

describe('addressProblem', () => {
	test('names what is missing', () => {
		const whole = { lines: ['A', 'B'], missing: false };
		expect(addressProblem({ address: whole, source: 'SCHOOL' })).toBeUndefined();
		expect(addressProblem({ address: undefined, source: 'SCHOOL' })).toBeUndefined();
		expect(
			addressProblem({ address: { lines: ['A', 'B'], missing: true }, source: 'PERSONAL' })
		).toBe('incomplete');
		expect(
			addressProblem({ address: { lines: ['A'], missing: true }, source: 'SCHOOL_HEAD' })
		).toBe('noSchool');
		expect(addressProblem({ address: { lines: ['A'], missing: true }, source: 'PERSONAL' })).toBe(
			'none'
		);
	});
});

describe('customAddressSchema', () => {
	test('lets a letter without a typed address through, and refuses too many lines', () => {
		expect(customAddressSchema.safeParse(undefined).success).toBe(true);
		expect(customAddressSchema.safeParse(null).success).toBe(true);
		expect(customAddressSchema.safeParse(['Schulleitung']).success).toBe(true);
		expect(customAddressSchema.safeParse(Array(9).fill('x')).success).toBe(false);
	});
});
