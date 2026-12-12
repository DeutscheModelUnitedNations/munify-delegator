/**
 * Pins down the patch on rumble (`patches/@m1212e%2Frumble@0.35.0.patch`): a live list query's
 * smart subscription runs the list resolver again on every change with the arguments of its first
 * run. rumble replaced `args.where` by the guarded where (`guardFilterInput`), so every re-run
 * guarded the already guarded where again, the statement roughly doubled per change, and after a
 * dozen changes drizzle overflowed the stack building it (`RangeError: Maximum call stack size
 * exceeded`, the team overview's papers in a running conference, #684). Should a rumble upgrade
 * drop the patch without fixing it upstream, this fails.
 */
import { expect, test, vi } from 'vitest';
import { defineRelations } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { boolean, pgTable, text } from 'drizzle-orm/pg-core';
import { rumble } from '@m1212e/rumble';

// Vite resolves graphql with the `development` condition (its `__dev__` build), Node the plain one
// that Pothos builds its types with; rumble's schema has to come from the latter.
vi.mock('graphql', () => import('../../../../node_modules/graphql/index.mjs'));

const conference = pgTable('conference', { id: text().primaryKey(), title: text().notNull() });
const delegation = pgTable('delegation', {
	id: text().primaryKey(),
	conferenceId: text().notNull(),
	applied: boolean().notNull(),
	motivation: text()
});
const schema = { conference, delegation };
const relations = defineRelations(schema, (r) => ({
	conference: { delegations: r.many.delegation() },
	delegation: {
		conference: r.one.conference({ from: r.delegation.conferenceId, to: r.conference.id })
	}
}));

test('a live list query sends the same statement on every change', async () => {
	// Answers every statement with no rows and keeps its text.
	const statements: string[] = [];
	const client = {
		query: async (query: string | { text: string }) => {
			statements.push(typeof query === 'string' ? query : query.text);
			return { rows: [], fields: [], rowCount: 0, command: 'SELECT' };
		}
	};
	// TYPE-SAFETY-EXCEPTION: drizzle only calls `query` on the client; a real pool would need a
	// database.
	const db = drizzle({ client: client as never, relations });
	const { abilityBuilder, object, query, pubsub, createYoga } = rumble({
		db,
		schema,
		context: () => ({}),
		actions: ['read', 'update', 'delete']
	});
	// A relation filter is guarded with the related table's read rules, a column filter with the
	// rules exposing the column: both add to the client's where.
	abilityBuilder.conference.allow('read').when({ where: { id: 'c1' } });
	abilityBuilder.delegation.allow('read').when({
		where: { conferenceId: 'c1' },
		columns: { id: true, conferenceId: true, applied: true }
	});
	object({ table: 'conference' });
	object({ table: 'delegation' });
	query({ table: 'delegation' });
	const delegations = pubsub({ table: 'delegation' });

	const yoga = createYoga();
	// TYPE-SAFETY-EXCEPTION: the rules above read nothing of the request; a real RequestEvent
	// would test SvelteKit, not rumble.
	const envelop = yoga.getEnveloped({} as never);
	const result = await envelop.subscribe({
		schema: envelop.schema,
		document: envelop.parse(`subscription($where: DelegationWhereInputArgument) {
			delegations(where: $where) { id applied }
		}`),
		variableValues: { where: { conference: { id: { eq: 'c1' } }, applied: { eq: true } } },
		contextValue: await envelop.contextFactory()
	});
	if (!(Symbol.asyncIterator in result)) throw new Error('expected a subscription');
	const updates = result[Symbol.asyncIterator]();

	const sent: string[] = [];
	for (let change = 0; change < 4; change++) {
		statements.length = 0;
		const update = await updates.next();
		expect(update.value?.errors).toBeUndefined();
		sent.push(statements.join('\n'));
		setTimeout(() => delegations.created(), 0);
	}
	await updates.return?.();

	expect(sent[0]).toContain('"conference"');
	for (const statement of sent.slice(1)) expect(statement).toBe(sent[0]);
});
