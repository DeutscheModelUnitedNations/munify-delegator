import { describe, expect, it } from 'vitest';
import { median, paymentTransferStatsOf, postalShipmentStatsOf } from './shipmentStats';

const now = new Date('2026-11-29T12:00:00Z');
const daysAgo = (days: number) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

describe('postalShipmentStatsOf', () => {
	const stats = postalShipmentStatsOf({
		lostAfterDays: 14,
		now,
		rows: [
			{ sentAt: null, arrivedAt: null, sentBySelf: null },
			{ sentAt: daysAgo(3), arrivedAt: null, sentBySelf: true },
			{ sentAt: daysAgo(20), arrivedAt: null, sentBySelf: false },
			{ sentAt: daysAgo(10), arrivedAt: daysAgo(6), sentBySelf: true },
			{ sentAt: daysAgo(9), arrivedAt: daysAgo(1), sentBySelf: false },
			{ sentAt: null, arrivedAt: daysAgo(2), sentBySelf: null }
		]
	});

	it('sorts everybody by where their documents are', () => {
		expect(stats).toMatchObject({
			expected: 6,
			notSent: 1,
			inTransit: 1,
			possiblyLost: 1,
			arrived: 3,
			arrivedAfterReport: 2,
			arrivedWithoutReport: 1,
			reportedBySupervisor: 2,
			lostAfterDays: 14
		});
	});

	it('tells how long post took and how long the rest has been waiting', () => {
		expect(stats.medianTransitDays).toBe(6);
		expect(stats.transitDays.find((bucket) => bucket.bucket === '3-5')?.count).toBe(1);
		expect(stats.transitDays.find((bucket) => bucket.bucket === '6-9')?.count).toBe(1);
		expect(stats.waitingDays.find((bucket) => bucket.bucket === '3-5')?.count).toBe(1);
		expect(stats.waitingDays.find((bucket) => bucket.bucket === '15+')?.count).toBe(1);
	});

	it('counts what was sent and what arrived per day, the last six weeks up to today', () => {
		expect(stats.timeline).toHaveLength(42);
		expect(stats.timeline.at(-1)?.date).toEqual(new Date('2026-11-29T00:00:00Z'));
		expect(
			stats.timeline.find((day) => day.date.toISOString().startsWith('2026-11-26'))?.sent
		).toBe(1);
		expect(
			stats.timeline.find((day) => day.date.toISOString().startsWith('2026-11-28'))?.arrived
		).toBe(1);
		expect(stats.timeline.reduce((total, day) => total + day.sent, 0)).toBe(4);
	});

	it('has no median before anything arrived after a report', () => {
		expect(postalShipmentStatsOf({ rows: [], lostAfterDays: 14, now }).medianTransitDays).toBe(
			null
		);
	});
});

describe('paymentTransferStatsOf', () => {
	const stats = paymentTransferStatsOf({
		now,
		rows: [
			{ amount: 75, transferReportedAt: daysAgo(2), recievedAt: null, covered: 1 },
			{ amount: 150, transferReportedAt: daysAgo(9), recievedAt: null, covered: 2 },
			{ amount: 75, transferReportedAt: daysAgo(6), recievedAt: daysAgo(3), covered: 1 },
			{ amount: 75, transferReportedAt: null, recievedAt: daysAgo(1), covered: 1 },
			{ amount: 37.5, transferReportedAt: null, recievedAt: null, covered: 1 }
		]
	});

	it('adds up the money on its way and what is overdue', () => {
		expect(stats).toMatchObject({
			inTransitCount: 2,
			inTransitAmount: 225,
			inTransitPeople: 3,
			overdueCount: 1,
			overdueAmount: 150,
			unreportedCount: 1,
			unreportedAmount: 37.5,
			receivedAmount: 150,
			medianTransferDays: 3
		});
	});

	it('sums the amounts per day', () => {
		expect(
			stats.timeline.find((day) => day.date.toISOString().startsWith('2026-11-27'))?.reported
		).toBe(75);
		expect(
			stats.timeline.find((day) => day.date.toISOString().startsWith('2026-11-26'))?.received
		).toBe(75);
	});
});

describe('median', () => {
	it('takes the middle, or the mean of the two middle values', () => {
		expect(median([5, 1, 3])).toBe(3);
		expect(median([4, 1, 3, 2])).toBe(2.5);
		expect(median([])).toBe(null);
	});
});
