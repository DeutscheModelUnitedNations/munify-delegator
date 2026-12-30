/**
 * Plumbing for the rules: turning a filter into a rule, and reading, changing or deleting one row
 * only if the caller's ability on its table allows it. A row the caller may not touch and a row
 * that does not exist both answer NOT_FOUND, so a refusal never tells whether the row is there.
 * Every helper that queries takes a `tx` (default `db`) to run inside a transaction.
 */
import { db, schema, type Transaction } from '#api/db/db';
import { sql, type SQL, type TableFilter } from 'drizzle-orm';
import type { PgUpdateSetSource } from 'drizzle-orm/pg-core';
import type { ApiContext } from '#api/rumble';
import type { Context } from '#api/context';
import { m } from '#lib/paraglide/messages';
import { apiError } from '#api/services/errors';

/**
 * The signed-in caller's user id, for the rules about the caller's own rows (their registration,
 * their papers, their co-delegates, …); undefined when nobody is signed in.
 *
 * Also undefined for an AI assistant's request (`ctx.mcp`): it is confined to one conference the
 * caller is on the team of, where they take part in no other way (one part per conference), so
 * these rules could only reach their rows of other conferences. The team rules know the caller
 * through `isTeamMemberOf`, which reads the session itself.
 */
export function callerUserId(ctx: Context) {
	return ctx.mcp ? undefined : ctx.oidc.user?.sub;
}

/**
 * The caller's user id where they act for themselves, for what only the person can have done
 * (watched, confirmed); undefined for an AI assistant and for whoever impersonates.
 */
export function callerAsThemselves(ctx: Context) {
	return ctx.oidc.impersonator ? undefined : callerUserId(ctx);
}

/**
 * Turns a filter into what `.when()` expects: the rule applies to the rows matching `filter`, and
 * to none when there is no filter (`isOwnUser` and friends return undefined for "nobody").
 */
export function grantWhere<W extends object>(filter: W | undefined) {
	return filter ? { where: filter } : undefined;
}

type RowAction = 'read' | 'update' | 'delete';

/** The tables whose rows have an `id` column, by the names their abilities go by. */
type TableWithId = {
	[K in keyof ApiContext['abilities']]: (typeof schema)[K] extends { id: unknown } ? K : never;
}[keyof ApiContext['abilities']];

type IdFilterable = {
	filter(action: RowAction): Promise<{
		merge(filter: { where: { id: string } }): { sql: { where: SQL | undefined } };
	}>;
};

/**
 * A SQL `where` matching the row `id` of `table` only if the caller may `action` it, for writing
 * through: `.where(await whereAllowed({ ctx, table: 'user', action: 'update', id }))` touches nothing
 * otherwise.
 * `extra` narrows it further (a role of one `kind`, a row of one conference). It is a relational
 * filter object, not SQL: a prebuilt condition names the table directly and breaks wherever the
 * relational API aliases it.
 */
async function whereAllowed<K extends TableWithId>({
	ctx,
	table,
	action,
	id,
	extra
}: {
	ctx: ApiContext;
	table: K;
	action: RowAction;
	id: string;
	extra?: TableFilter<(typeof schema)[K]>;
}) {
	const ability: IdFilterable = ctx.abilities[table];
	// `id` last, so `extra` can never widen the match to another row
	return (await ability.filter(action)).merge({ where: { ...extra, id } }).sql.where;
}

/**
 * Throws NOT_FOUND unless the caller may `action` the row `id` of `table`. For a check ahead of
 * other work; to just change or delete the row, use `updateIfAllowed` / `deleteIfAllowed`.
 */
export async function assertAllowed<K extends TableWithId>({
	ctx,
	table,
	action,
	id,
	options = {}
}: {
	ctx: ApiContext;
	table: K;
	action: RowAction;
	id: string;
	options?: {
		extra?: TableFilter<(typeof schema)[K]>;
		message?: () => string;
		tx?: Transaction | typeof db;
	};
}) {
	const [row] = await (options.tx ?? db)
		.select({ found: sql`1` })
		.from(schema[table])
		.where(await whereAllowed({ ctx, table, action, id, extra: options.extra }))
		.limit(1);
	if (!row) {
		const message =
			options.message ??
			(action === 'update' ? m.updateNotFoundOrForbidden : m.deleteNotFoundOrForbidden);
		throw apiError({ code: 'NOT_FOUND', message: message() });
	}
}

/** Sets `values` on the row `id` of `table` if the caller may update it; NOT_FOUND otherwise. */
export async function updateIfAllowed<K extends TableWithId>({
	ctx,
	table,
	id,
	values,
	tx = db
}: {
	ctx: ApiContext;
	table: K;
	id: string;
	values: PgUpdateSetSource<(typeof schema)[K]>;
	tx?: Transaction | typeof db;
}) {
	const updated = await tx
		.update(schema[table])
		.set(values)
		.where(await whereAllowed({ ctx, table, action: 'update', id }))
		.returning({ id: schema[table].id });
	if (updated.length === 0) {
		throw apiError({ code: 'NOT_FOUND', message: m.updateNotFoundOrForbidden() });
	}
}

/** Deletes the row `id` of `table` if the caller may delete it; NOT_FOUND otherwise. */
export async function deleteIfAllowed<K extends TableWithId>({
	ctx,
	table,
	id,
	options = {}
}: {
	ctx: ApiContext;
	table: K;
	id: string;
	options?: { message?: () => string; tx?: Transaction | typeof db };
}) {
	const deleted = await (options.tx ?? db)
		.delete(schema[table])
		.where(await whereAllowed({ ctx, table, action: 'delete', id }))
		.returning({ id: schema[table].id });
	if (deleted.length === 0) {
		throw apiError({
			code: 'NOT_FOUND',
			message: (options.message ?? m.deleteNotFoundOrForbidden)()
		});
	}
}

/**
 * A filter's list query (`….query.many`) without rumble's default limit, for a resolver that works
 * over every row of a conference itself (groups, checks or counts them): cut off at the limit, its
 * answer would be wrong without anybody noticing.
 */
export const withoutLimit = <Query extends object>(query: Query) => ({
	...query,
	limit: undefined
});
