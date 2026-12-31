/**
 * Plumbing for the rules: turning a filter into a rule, and reading, changing or deleting one row
 * only if the caller's ability on its table allows it. A row the caller may not touch and a row
 * that does not exist both answer NOT_FOUND, so a refusal never tells whether the row is there.
 * Every helper that queries takes a `tx` (default `db`) to run inside a transaction.
 */
import { db, schema, type Transaction } from '#api/db/db';
import { and, sql, type AnyTableFilter, type SQL, type TableFilter } from 'drizzle-orm';
import { rowsMatching } from '#api/db/whereRows';
import type { PgTable, PgUpdateSetSource } from 'drizzle-orm/pg-core';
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
 * The caller's user id for what a person does as themselves, as participant or registrant (their
 * registration, their paper, their read receipts, their own row): the owner the action is about.
 * Refuses (FORBIDDEN) an AI assistant's request (`ctx.mcp`): it acts with the caller's account in
 * a conference the caller is on the team of, never as a participant, as the rules do
 * (`callerUserId`). Where an owner is only compared with somebody else and a team permission is
 * the other way in, compare with `callerUserId` instead, so an assistant falls through to the team
 * check.
 */
export function callerAsParticipant(ctx: Context) {
	const userId = ctx.mustBeLoggedIn().sub;
	if (ctx.mcp) throw apiError({ code: 'FORBIDDEN', message: m.onlyInPersonNotAssistant() });
	return userId;
}

/**
 * The caller's user id to record who did something (the uploader, the sender, who decided): an AI
 * assistant is recorded as the account it acts with. Never compare an owner with it, which is what
 * `callerAsParticipant` and `callerUserId` are for.
 */
export function actingUserId(ctx: Context) {
	return ctx.mustBeLoggedIn().sub;
}

/**
 * `actingUserId` for a rule, which never throws: undefined when nobody is signed in. For the rules
 * that let an assistant reach its person's own rows (review drafts, readable snippets), which
 * confine it to the conference of its tool call themselves.
 */
export function actingUserIdIfAny(ctx: Context) {
	return ctx.oidc.user?.sub;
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

/** The tables by the names their abilities go by, without the views. */
type SchemaKey = keyof ApiContext['guarded'] & keyof typeof schema;
type Table = { [K in SchemaKey]: (typeof schema)[K] extends PgTable ? K : never }[SchemaKey];

/** Those of them whose rows have an `id` column. */
type TableWithId = {
	[K in Table]: (typeof schema)[K] extends { id: unknown } ? K : never;
}[Table];

type FilterOf<K extends Table> = TableFilter<(typeof schema)[K]>;

/** The condition of the rows the caller may `action`, for a query on the table or an alias of it. */
function rowsAllowed({
	ctx,
	table,
	action
}: {
	ctx: ApiContext;
	table: Table;
	action: RowAction;
}): Promise<(table?: PgTable) => SQL | undefined> {
	const tables: Record<Table, { sql: (action: RowAction) => Promise<() => SQL | undefined> }> =
		ctx.guarded;
	return tables[table].sql(action);
}

/**
 * A relational `where` for `db.query`: the rows matching `where` that the caller may `action`. It
 * limits rows, not columns: what a rule masks is in the result, so nothing of it may go out by
 * another way than the row's key.
 */
export async function allowed<K extends Table, W extends object>({
	ctx,
	table,
	action,
	where
}: {
	ctx: ApiContext;
	table: K;
	action: RowAction;
	where: W;
}) {
	return { AND: [where, { RAW: await ctx.guarded[table].sql(action) }] };
}

/** `allowed` as SQL, for a statement that is no relational query. */
export async function allowedSql<K extends Table>(args: {
	ctx: ApiContext;
	table: K;
	action: RowAction;
	where: FilterOf<K>;
}): Promise<SQL | undefined>;
export async function allowedSql({
	ctx,
	table,
	action,
	where
}: {
	ctx: ApiContext;
	table: Table;
	action: RowAction;
	where: AnyTableFilter;
}) {
	const may = await rowsAllowed({ ctx, table, action });
	return and(may(), rowsMatching({ table: schema[table], filter: where }));
}

/**
 * A SQL `where` matching the row `id` of `table` only if the caller may `action` it, for writing
 * through: `.where(await whereAllowed({ ctx, table: 'user', action: 'update', id }))` touches nothing
 * otherwise.
 * `extra` narrows it further (a role of one `kind`, a row of one conference). It is a relational
 * filter object, not SQL: a prebuilt condition names the table directly and breaks wherever the
 * relational API aliases it.
 */
async function whereAllowed<K extends TableWithId>(args: {
	ctx: ApiContext;
	table: K;
	action: RowAction;
	id: string;
	extra?: FilterOf<K>;
}): Promise<SQL | undefined>;
async function whereAllowed({
	ctx,
	table,
	action,
	id,
	extra
}: {
	ctx: ApiContext;
	table: TableWithId;
	action: RowAction;
	id: string;
	extra?: object;
}) {
	const may = await rowsAllowed({ ctx, table, action });
	return and(may(), rowsMatching({ table: schema[table], filter: { ...extra, id: { eq: id } } }));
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
