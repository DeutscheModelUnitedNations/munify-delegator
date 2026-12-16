import { describe, expect, it } from 'vitest';
import {
	isCriticalTag,
	isRateableOutcome,
	responseRatePercent,
	reviewerEffectBand,
	weekOf
} from './reviewFeedback';

describe('review feedback helpers', () => {
	it('asks only about reviews that gave feedback', () => {
		expect(isRateableOutcome('ACCEPTED')).toBe(true);
		expect(isRateableOutcome('CHANGES_REQUESTED')).toBe(true);
		expect(isRateableOutcome('NOT_REVIEWED')).toBe(false);
		expect(isRateableOutcome('SUBMITTED')).toBe(false);
	});

	it('tells critical tags from positive ones', () => {
		expect(isCriticalTag('TOO_HARSH')).toBe(true);
		expect(isCriticalTag('CLEAR')).toBe(false);
	});

	it('computes the response rate in whole percent', () => {
		expect(responseRatePercent({ rated: 0, rateable: 0 })).toBeNull();
		expect(responseRatePercent({ rated: 1, rateable: 3 })).toBe(33);
		expect(responseRatePercent({ rated: 5, rateable: 4 })).toBe(100);
	});

	it('keeps only the Monday of the week, in UTC', () => {
		expect(weekOf(new Date('2026-12-17T15:42:00Z')).toISOString()).toBe('2026-12-14T00:00:00.000Z');
		expect(weekOf(new Date('2026-12-14T00:00:01Z')).toISOString()).toBe('2026-12-14T00:00:00.000Z');
		expect(weekOf(new Date('2026-12-20T23:59:59Z')).toISOString()).toBe('2026-12-14T00:00:00.000Z');
	});

	it('puts the reviewer effect into words by band', () => {
		expect(reviewerEffectBand(0)).toBe('UNIFORM');
		expect(reviewerEffectBand(0.049)).toBe('UNIFORM');
		expect(reviewerEffectBand(0.05)).toBe('MODERATE');
		expect(reviewerEffectBand(0.15)).toBe('STRONG');
		expect(reviewerEffectBand(1)).toBe('STRONG');
	});
});
