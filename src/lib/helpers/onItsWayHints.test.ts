import { describe, expect, it } from 'vitest';
import { shipmentsHintOf, transfersHintOf } from './onItsWayHints';

describe('shipmentsHintOf', () => {
	it('shows nothing when the figures are missing (#778)', () => {
		expect(shipmentsHintOf(undefined)).toBeUndefined();
		expect(shipmentsHintOf(null)).toBeUndefined();
	});

	it('shows nothing while nothing is on its way', () => {
		expect(shipmentsHintOf({ inTransit: 0, possiblyLost: 0, lostAfterDays: 14 })).toBeUndefined();
	});

	it('informs about post on its way', () => {
		expect(shipmentsHintOf({ inTransit: 3, possiblyLost: 0, lostAfterDays: 14 })).toEqual({
			inTransit: 3,
			possiblyLost: 0,
			lostAfterDays: 14,
			tone: 'info'
		});
	});

	it('warns about post that should have come', () => {
		expect(shipmentsHintOf({ inTransit: 0, possiblyLost: 2, lostAfterDays: 14 })?.tone).toBe(
			'warning'
		);
	});
});

describe('transfersHintOf', () => {
	const none = {
		inTransitCount: 0,
		inTransitAmount: 0,
		overdueCount: 0,
		overdueAmount: 0,
		overdueAfterDays: 10
	};

	it('shows nothing when the figures are missing (#778)', () => {
		expect(transfersHintOf(undefined)).toBeUndefined();
		expect(transfersHintOf(null)).toBeUndefined();
	});

	it('shows nothing while nobody said they transferred', () => {
		expect(transfersHintOf(none)).toBeUndefined();
	});

	it('informs about money on its way', () => {
		expect(transfersHintOf({ ...none, inTransitCount: 2, inTransitAmount: 150 })).toEqual({
			...none,
			inTransitCount: 2,
			inTransitAmount: 150,
			tone: 'info'
		});
	});

	it('warns about overdue transfers', () => {
		expect(
			transfersHintOf({
				...none,
				inTransitCount: 2,
				inTransitAmount: 150,
				overdueCount: 1,
				overdueAmount: 75
			})?.tone
		).toBe('warning');
	});
});
