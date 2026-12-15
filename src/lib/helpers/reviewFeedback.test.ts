import { describe, expect, it } from 'vitest';
import {
	distributionShares,
	isCriticalTag,
	isRateableOutcome,
	responseRatePercent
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

	it('turns a distribution into shares', () => {
		expect(distributionShares([0, 0, 0, 0, 0])).toEqual([0, 0, 0, 0, 0]);
		expect(distributionShares([1, 0, 1, 0, 2])).toEqual([25, 0, 25, 0, 50]);
	});
});
