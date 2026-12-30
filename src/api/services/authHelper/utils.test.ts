import { describe, expect, test, vi } from 'vitest';
import { eq, type SQL } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import { committee } from '#api/db/schema/index';

vi.mock('#api/db/db', async () => ({ db: {}, schema: await import('#api/db/schema/index') }));

const { assertAllowed } = await import('./utils');
const { db } = await import('#api/db/db');
const { m } = await import('#lib/paraglide/messages');

/** A caller whose ability on committees reaches those of the conference `mine`. */
const asked: string[] = [];
const ctx = {
	guarded: {
		committee: {
			sql: async (action: string) => {
				asked.push(action);
				return () => eq(committee.conferenceId, 'mine');
			}
		}
	}
};

/** The conditions the rows were looked up by, as SQL. */
const conditions: { sql: string; params: unknown[] }[] = [];

/** A database whose select finds `rows`. */
function fakeDb(rows: object[]) {
	const chain = {
		from: () => chain,
		where: (condition: SQL) => {
			const { sql, params } = new PgDialect().sqlToQuery(condition);
			conditions.push({ sql, params });
			return chain;
		},
		limit: async () => rows
	};
	return { select: () => chain };
}

const check = (args: {
	action: 'update' | 'delete';
	found: boolean;
	options?: { extra?: { conferenceId: string }; message?: () => string; inTx?: boolean };
}) => {
	const found = fakeDb(args.found ? [{ found: 1 }] : []);
	const { inTx, ...options } = args.options ?? {};
	if (!inTx) Object.assign(db, found);
	return assertAllowed({
		// TYPE-SAFETY-EXCEPTION: a context and transaction with only what the check reads
		ctx: ctx as never,
		table: 'committee',
		action: args.action,
		id: 'row',
		options: { ...options, tx: inTx ? (found as never) : undefined }
	});
};

const messageOf = (promise: Promise<unknown>) =>
	promise.then(
		() => undefined,
		(error: Error) => error.message
	);

describe('assertAllowed', () => {
	test("passes when the caller's ability reaches the row", async () => {
		asked.length = conditions.length = 0;
		await expect(check({ action: 'update', found: true })).resolves.toBeUndefined();
		await expect(
			check({ action: 'delete', found: true, options: { inTx: true } })
		).resolves.toBeUndefined();
		expect(asked).toEqual(['update', 'delete']);
		const reachable = {
			sql: '(("committee"."conference_id" = $1) and ("committee"."id" = $2))',
			params: ['mine', 'row']
		};
		expect(conditions).toEqual([reachable, reachable]);
	});

	test('narrows the row by the extra filter when there is one', async () => {
		asked.length = conditions.length = 0;
		const extra = { conferenceId: 'conf' };
		await check({ action: 'update', found: true, options: { extra } });
		expect(conditions[0]?.params).toEqual(['mine', 'conf', 'row']);
	});

	test('answers NOT_FOUND worded for the action, or with the message given', async () => {
		expect(await messageOf(check({ action: 'update', found: false }))).toBe(
			m.updateNotFoundOrForbidden()
		);
		expect(await messageOf(check({ action: 'delete', found: false }))).toBe(
			m.deleteNotFoundOrForbidden()
		);
		expect(
			await messageOf(check({ action: 'update', found: false, options: { message: () => 'gone' } }))
		).toBe('gone');
	});
});
