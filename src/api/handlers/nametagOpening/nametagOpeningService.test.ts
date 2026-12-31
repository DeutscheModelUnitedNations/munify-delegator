import { beforeEach, describe, expect, test, vi } from 'vitest';
import { PgDialect } from 'drizzle-orm/pg-core';
import type { SQL } from 'drizzle-orm';
import * as schema from '#api/db/schema/index';
import { NAMETAG_OPENING_VALID_MS } from '#lib/helpers/nametagOpening';

const { findFirst, onConflictDoUpdate, values, deleteWhere, created } = vi.hoisted(() => {
	const onConflictDoUpdate = vi.fn();
	return {
		findFirst: vi.fn(),
		onConflictDoUpdate,
		values: vi.fn(() => ({ onConflictDoUpdate })),
		deleteWhere: vi.fn<(where: SQL) => void>(),
		created: vi.fn()
	};
});
vi.mock('#api/db/db', () => ({
	schema,
	db: {
		query: { conferenceParticipant: { findFirst } },
		insert: () => ({ values }),
		delete: () => ({ where: deleteWhere })
	}
}));
vi.mock('#api/pubsub', () => ({ nametagOpeningPubsub: { created } }));

const { recordNametagOpening } = await import('./nametagOpeningService');

const now = new Date(Date.UTC(2026, 10, 8, 9, 0, 0));
const record = () => recordNametagOpening({ userId: 'ada', conferenceId: 'mun', now });

beforeEach(() => vi.clearAllMocks());

describe('recordNametagOpening', () => {
	test("moves the participant's one row on and tells the lists", async () => {
		findFirst.mockResolvedValue({ id: 'p1' });
		expect(await record()).toBe(true);
		expect(values).toHaveBeenCalledWith({ conferenceParticipantId: 'p1', openedAt: now });
		expect(onConflictDoUpdate).toHaveBeenCalledWith(
			expect.objectContaining({ set: { openedAt: now, updatedAt: now } })
		);
		expect(created).toHaveBeenCalledOnce();
	});

	test('deletes what is no longer suggested', async () => {
		findFirst.mockResolvedValue({ id: 'p1' });
		await record();
		const { sql, params } = new PgDialect().sqlToQuery(deleteWhere.mock.calls[0][0]);
		expect(sql).toContain('"opened_at" <');
		const cutoff = new Date(now.getTime() - NAMETAG_OPENING_VALID_MS);
		expect(params.map((param) => new Date(String(param)).getTime())).toEqual([cutoff.getTime()]);
	});

	test('writes nothing for somebody without a participant row', async () => {
		findFirst.mockResolvedValue(undefined);
		expect(await record()).toBe(false);
		expect(values).not.toHaveBeenCalled();
		expect(created).not.toHaveBeenCalled();
	});
});
