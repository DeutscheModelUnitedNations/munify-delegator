import { describe, expect, it } from 'vitest';
import { shipmentLook } from './shipmentLook';

const now = new Date('2026-11-29T12:00:00Z');
const onDay = (date: Date | string) => new Date(date).toISOString().slice(0, 10);
const base = { now, onDay, sentAt: null, arrivedAt: null };

describe('shipmentLook', () => {
	it('names the date that says where the documents are', () => {
		expect(shipmentLook({ ...base, shipment: 'ARRIVED', arrivedAt: now })).toMatchObject({
			color: 'badge-success',
			label: expect.stringContaining('2026-11-29')
		});
		expect(
			shipmentLook({ ...base, shipment: 'IN_TRANSIT', sentAt: new Date('2026-11-27') }).label
		).toContain('2026-11-27');
		expect(
			shipmentLook({ ...base, shipment: 'POSSIBLY_LOST', sentAt: new Date('2026-11-09T12:00:00Z') })
				.label
		).toContain('20');
	});

	it('does without dates', () => {
		for (const shipment of ['ARRIVED', 'IN_TRANSIT', 'POSSIBLY_LOST', 'NOT_SENT'] as const) {
			expect(shipmentLook({ ...base, shipment }).label).not.toBe('');
		}
		expect(shipmentLook({ ...base, shipment: 'NOT_SENT' }).color).toBe('badge-neutral');
	});
});
