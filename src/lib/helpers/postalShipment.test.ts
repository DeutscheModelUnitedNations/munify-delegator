import { describe, expect, it } from 'vitest';
import { daysBetween, postalShipmentOf } from './postalShipment';

const now = new Date('2026-11-29T12:00:00Z');
const daysAgo = (days: number) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

describe('postalShipmentOf', () => {
	it('is not sent while nobody said so and nothing arrived', () => {
		expect(postalShipmentOf({ sentAt: null, arrivedAt: null, lostAfterDays: 14, now })).toBe(
			'NOT_SENT'
		);
	});

	it('is in transit after the report, until the threshold', () => {
		expect(postalShipmentOf({ sentAt: daysAgo(13), arrivedAt: null, lostAfterDays: 14, now })).toBe(
			'IN_TRANSIT'
		);
	});

	it('is possibly lost from the threshold on', () => {
		expect(postalShipmentOf({ sentAt: daysAgo(14), arrivedAt: null, lostAfterDays: 14, now })).toBe(
			'POSSIBLY_LOST'
		);
	});

	it('is arrived once anything reached the team, reported or not', () => {
		expect(
			postalShipmentOf({ sentAt: daysAgo(30), arrivedAt: daysAgo(2), lostAfterDays: 14, now })
		).toBe('ARRIVED');
		expect(postalShipmentOf({ sentAt: null, arrivedAt: daysAgo(2), lostAfterDays: 14, now })).toBe(
			'ARRIVED'
		);
	});
});

describe('daysBetween', () => {
	it('counts whole days and never goes below 0', () => {
		expect(daysBetween({ from: daysAgo(2.5), to: now })).toBe(2);
		expect(daysBetween({ from: now, to: daysAgo(1) })).toBe(0);
	});
});
