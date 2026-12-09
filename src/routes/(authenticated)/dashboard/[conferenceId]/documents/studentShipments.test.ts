import { describe, expect, it } from 'vitest';
import { sendable, studentShipmentRows } from './studentShipments';

const now = new Date('2026-11-29T12:00:00Z');
const daysAgo = (days: number) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
const student = (
	id: string,
	familyName: string,
	{
		sentAt = null,
		arrivedAt = null,
		sheets = [{ supersededAt: null }]
	}: {
		sentAt?: Date | null;
		arrivedAt?: Date | null;
		sheets?: { supersededAt: Date | null }[];
	} = {}
) => ({
	user: { givenName: 'A', familyName },
	participant: { id, postalSentAt: sentAt, postalArrivedAt: arrivedAt, guardianSheets: sheets }
});

describe('studentShipmentRows', () => {
	const rows = studentShipmentRows({
		lostAfterDays: 14,
		now,
		registrations: [
			student('c', 'Weber', { sentAt: daysAgo(20) }),
			student('a', 'Albers'),
			student('b', 'Meyer', { sentAt: daysAgo(2) }),
			student('d', 'Zander', { arrivedAt: daysAgo(1) }),
			// the same person through a second supervisor registration
			student('a', 'Albers'),
			// of age or not printed yet: no sheet to post
			student('e', 'Ebert', { sheets: [] }),
			student('f', 'Fuchs', { sheets: [{ supersededAt: daysAgo(3) }] })
		]
	});

	it('lists everybody with a current sheet once, by name, with where it is', () => {
		expect(rows.map((row) => [row.participantId, row.shipment])).toEqual([
			['a', 'NOT_SENT'],
			['b', 'IN_TRANSIT'],
			['c', 'POSSIBLY_LOST'],
			['d', 'ARRIVED']
		]);
	});

	it('offers only documents nobody reported and that did not arrive', () => {
		expect(sendable(rows).map((row) => row.participantId)).toEqual(['a']);
	});
});
