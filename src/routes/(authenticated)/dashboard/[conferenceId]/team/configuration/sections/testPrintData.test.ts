import { describe, expect, test } from 'vitest';
import { layoutsWithDraft, templateOrDefault } from './testPrintData';

describe('templateOrDefault', () => {
	test('turns a missing template into undefined', () => {
		expect(templateOrDefault(null)).toBeUndefined();
		expect(templateOrDefault(undefined)).toBeUndefined();
		expect(templateOrDefault('<p>x</p>')).toBe('<p>x</p>');
	});
});

describe('layoutsWithDraft', () => {
	test('keeps the stored layouts without a draft', () => {
		const stored = { certificate: { name: 1 } };
		expect(layoutsWithDraft({ stored })).toBe(stored);
	});

	test('puts the draft in place of the stored certificate, also without stored layouts', () => {
		expect(layoutsWithDraft({ stored: { other: 1, certificate: 2 }, draft: 3 })).toEqual({
			other: 1,
			certificate: 3
		});
		expect(layoutsWithDraft({ stored: null, draft: 3 })).toEqual({ certificate: 3 });
	});
});
