import { beforeEach, describe, expect, it, vi } from 'vitest';

const { state, published } = vi.hoisted(() => {
	const state: { arrived: { id: string }[]; changed: { id: string }[]; set: object[] } = {
		arrived: [],
		changed: [],
		set: []
	};
	return { state, published: [] as string[][] };
});

vi.mock('#api/db/db', async () => {
	const tx = {
		select: () => ({ from: () => ({ where: () => ({ for: async () => state.arrived }) }) }),
		update: () => ({
			set: (set: object) => {
				state.set.push(set);
				return { where: () => ({ returning: async () => state.changed }) };
			}
		})
	};
	return {
		db: { transaction: (run: (t: typeof tx) => unknown) => run(tx) },
		schema: await import('#api/db/schema/index')
	};
});
vi.mock('#api/pubsub', () => ({
	agreementDetailPubsub: {},
	conferenceParticipantPubsub: { updated: (ids: string[]) => published.push(ids) }
}));
vi.mock('#api/handlers/school/schoolService', () => ({}));
vi.mock('#api/handlers/agreementDetail/agreementDetailService', () => ({}));

const { reportPostalSent } = await import('./conferenceParticipantService');

beforeEach(() => {
	state.arrived = [];
	state.changed = [];
	state.set = [];
	published.length = 0;
});

describe('reportPostalSent', () => {
	it('notes the report with its reporter and announces the rows it changed', async () => {
		state.changed = [{ id: 'a' }, { id: 'b' }];
		expect(
			await reportPostalSent({ participantIds: ['a', 'b'], sent: true, reporterId: 'supervisor' })
		).toBe(2);
		expect(state.set).toEqual([
			expect.objectContaining({ postalSentAt: expect.any(Date), postalSentById: 'supervisor' })
		]);
		expect(published).toEqual([['a', 'b']]);
	});

	it('takes a report back', async () => {
		state.changed = [{ id: 'a' }];
		await reportPostalSent({ participantIds: ['a'], sent: false, reporterId: 'self' });
		expect(state.set).toEqual([
			expect.objectContaining({ postalSentAt: null, postalSentById: null })
		]);
	});

	it('announces nothing when nothing changed (reported before)', async () => {
		expect(await reportPostalSent({ participantIds: ['a'], sent: true, reporterId: 'self' })).toBe(
			0
		);
		expect(published).toEqual([]);
	});

	it('refuses documents that arrived, either way', async () => {
		state.arrived = [{ id: 'a' }];
		for (const sent of [true, false]) {
			await expect(
				reportPostalSent({ participantIds: ['a', 'b'], sent, reporterId: 'self' })
			).rejects.toMatchObject({ extensions: { code: 'CONFLICT' } });
		}
		expect(state.set).toEqual([]);
	});
});
