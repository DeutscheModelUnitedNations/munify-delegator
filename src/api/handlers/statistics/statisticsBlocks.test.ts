import { beforeEach, describe, expect, it, vi } from 'vitest';
import { postalShipmentRowsOf } from './shipmentData';
import { statisticsOf } from './statisticsBlocks';
import { statisticsRowsOf } from './statisticsData';

vi.mock('#api/db/db', () => ({ db: {}, schema: {} }));
vi.mock('#api/handlers/conference/conferenceService', () => ({ offeredSeatsOf: vi.fn() }));
// its types live on the rumble instance, which needs the whole environment
vi.mock('./messageTypes', () => ({ messageStatsOf: vi.fn() }));
vi.mock('./shipmentData', () => ({
	postalShipmentRowsOf: vi.fn(async () => [{ sentAt: null, arrivedAt: null, sentBySelf: null }]),
	postalLostAfterDaysOf: vi.fn(async () => 14),
	paymentTransferRowsOf: vi.fn(async () => [])
}));

describe('statisticsOf', () => {
	const rows = statisticsRowsOf('c1');
	const people = vi.spyOn(rows, 'people').mockResolvedValue([]);
	const papers = vi.spyOn(rows, 'papers').mockResolvedValue([]);
	const blocks = statisticsOf({
		conferenceId: 'c1',
		conference: { startConference: new Date(), applicationDeadline: new Date() },
		filter: 'ALL',
		rows
	});

	beforeEach(() => vi.clearAllMocks());

	it('reads nothing until a block is asked for', () => {
		expect(Object.values(blocks).every((block) => typeof block === 'function')).toBe(true);
		expect(people).not.toHaveBeenCalled();
		expect(postalShipmentRowsOf).not.toHaveBeenCalled();
	});

	it('reads for a block only what it is computed from', async () => {
		await blocks.gender();
		expect(people).toHaveBeenCalledOnce();
		expect(papers).not.toHaveBeenCalled();
		expect(postalShipmentRowsOf).not.toHaveBeenCalled();
	});

	it('reads the row of every participant only for the postal documents', async () => {
		expect(await blocks.postalShipments()).toMatchObject({ expected: 1, notSent: 1 });
		expect(postalShipmentRowsOf).toHaveBeenCalledOnce();
	});
});
