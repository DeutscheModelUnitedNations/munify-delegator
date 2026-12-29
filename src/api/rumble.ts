import { redisPubSub, rumble } from '@m1212e/rumble';
import type { RequestEvent } from '@sveltejs/kit';
import { trace } from '@opentelemetry/api';
import { dev } from '$app/env';
import { OTEL_ENDPOINT_URL, OTEL_SERVICE_NAME, OTEL_SERVICE_VERSION } from '$app/env/private';
import { closeOnShutdown } from './services/shutdown';
import { graphqlLogger } from '#lib/logger';
import { databaseRuleError } from './services/errors';
import { createResolverFailureLog } from './services/requestFailure';
import { db } from './db/db';
import { context, type Context } from './context';
import { instanceSignals, publisher, subscriber, type TableAction } from './instanceSignals';
import { announceThrough } from './pubsub';
import * as schema from './db/schema/index';

/** An ioredis connection as rumble listens on one: its types know only one channel per call. */
function channelsOf(client: NonNullable<typeof subscriber>) {
	return {
		publish: (channel: string, message: string) => client.publish(channel, message),
		subscribe: (channel: string) => client.subscribe(channel),
		unsubscribe: (channel: string) => client.unsubscribe(channel),
		on: (event: 'message', listener: (channel: string, message: string) => void) =>
			client.on(event, listener),
		off: (event: 'message', listener: (channel: string, message: string) => void) =>
			client.off(event, listener)
	};
}

/** What the abilities can allow. */
type Action = 'read' | 'update' | 'delete';

/** The tables guarded by the caller's abilities, as resolvers get them. */
export type Guarded = Parameters<
	Parameters<
		Awaited<ReturnType<typeof rumble<typeof db, Context, Action, RequestEvent>>>['queryField']
	>[1]['resolve']
>[0]['guarded'];

/**
 * What resolvers and permission checks get of a request: the app's `Context` and the tables
 * guarded by the caller's abilities. `guarded` belongs to the running request, so it is there from
 * the first resolver on, never in an ability rule.
 */
export type ApiContext = Context & { guarded: Guarded };

/** The context of a request; `prepared` hands it `guarded` once a resolver runs. */
export function apiContext(event: RequestEvent): ApiContext {
	let tables: Guarded | undefined;
	return {
		...context(event),
		get guarded() {
			if (!tables) throw new Error('`guarded` is only there while a resolver runs');
			return tables;
		},
		set guarded(guarded) {
			tables = guarded;
		}
	};
}

const reportFailure = createResolverFailureLog();

export const r = await rumble<typeof db, ApiContext, Action, RequestEvent>({
	db,
	context: (_request, { event }) => {
		if (!event) throw new Error('The API needs the request event');
		return apiContext(event);
	},
	isAI: (ctx) => !!ctx.mcp,
	actions: ['read', 'update', 'delete'],
	defaultLimit: 1000,
	search: { threshold: 0.3 },
	pubsub:
		publisher && subscriber
			? redisPubSub({ publisher: channelsOf(publisher), subscriber: channelsOf(subscriber) })
			: undefined,
	limits: {
		// the paper hub's papers by committee name each paper's nation seven levels down
		maxDepth: 7,
		// counts every list with its limit, multiplied with those around it: with a default limit of
		// 1000, no list within a list would be allowed
		maxRows: null
	},
	apiDocs: dev,
	exposeErrors: dev,
	otel: {
		enabled: !!OTEL_ENDPOINT_URL,
		tracer: trace.getTracer(OTEL_SERVICE_NAME, OTEL_SERVICE_VERSION),
		includeVariables: false
	},
	// The trace ids come from the logger itself, on every line (`#lib/logger`)
	logger: { logger: graphqlLogger, includeVariables: false, injectTraceId: false },
	// Unexpected errors are masked in production, and reported here: the answer, and every page
	// reporting it, would carry only "Unexpected error.".
	onError: (message, { error, path }) => reportFailure({ error: error ?? message, path })
});

closeOnShutdown(() => r.close());
announceThrough(r);

type Resolving = { context: ApiContext; guarded: Guarded };

/**
 * Prepares a field's resolver: `ctx.guarded` for the permission checks, which take the context
 * alone, and the refusals of the database's rules as the errors they stand for.
 */
function prepared<Config extends { resolve: (params: never) => unknown }>(
	config: Config,
	{ after }: { after?: (ctx: ApiContext) => void } = {}
): Config {
	const resolve = async (params: Resolving) => {
		params.context.guarded = params.guarded;
		try {
			// TYPE-SAFETY-EXCEPTION: rumble types the parameters per field, this runs for any of them
			return await config.resolve(params as never);
		} catch (error) {
			throw databaseRuleError(error) ?? error;
		} finally {
			after?.(params.context);
		}
	};
	return { ...config, resolve };
}

/** Adds a query field with a resolver of its own. */
export const queryField: typeof r.queryField = (name, config) =>
	r.queryField(name, prepared(config));

/**
 * Adds a mutation field. Rumble resolves the caller's abilities again after each mutation; the
 * facts they are built from (`callerFacts`) are dropped with them.
 */
export const mutationField: typeof r.mutationField = (name, config) =>
	r.mutationField(
		name,
		prepared(config, { after: ({ callerFactsCache }) => callerFactsCache.clear() })
	);

/** Exposes a table as a GraphQL type, with fields of its own next to its columns and relations. */
export const implementObject: typeof r.implementObject = ({ fields, ...config }) =>
	r.implementObject({
		...config,
		...(fields && {
			fields: (t: Parameters<typeof fields>[0]) =>
				fields({ field: (field) => t.field(prepared(field)) })
		})
	});

export const { implementQuery, implementCount, enumType, inputType, objectType, abilities } = r;

type Schema = typeof schema;
type EnumName = {
	[K in keyof Schema]: Schema[K] extends { enumName: string; enumValues: string[] } ? K : never;
}[keyof Schema];

type EnumTypeRef<Name extends EnumName> = ReturnType<
	typeof r.enumType<`${Capitalize<Name>}Enum`, Schema[Name]['enumValues'][number]>
>;

const databaseEnums = new Map<string, unknown>();

/**
 * One of the database's enums as a GraphQL type, for arguments and fields of our own: the type the
 * columns have, by the name rumble gives it.
 */
export function databaseEnum<const Name extends EnumName>(name: Name): EnumTypeRef<Name> {
	const typeName = `${name.charAt(0).toUpperCase()}${name.slice(1)}Enum`;
	const type = databaseEnums.get(name) ?? r.enumType(typeName, { values: schema[name].enumValues });
	databaseEnums.set(name, type);
	// TYPE-SAFETY-EXCEPTION: what `enumType` answers for this name and these values
	return type as EnumTypeRef<Name>;
}

type Table = Parameters<typeof r.changed>[0];

/** A table to hear of, or only some of what happens to it. */
type Watched = Table | { table: Table; on: readonly TableAction[] };

/** How long `liveQueryField` gathers changes before it reads again. */
const LIVE_DEBOUNCE_MS = 50;

/**
 * Adds a query field with a resolver of its own and its subscription twin, which reads again
 * whenever one of the `tables` changes: `client.subscribe.x(...)` for what rumble's own queries of
 * a table have by themselves.
 *
 * Each run gets a context of its own: the caller may have lost what they had a moment ago.
 */
export function liveQueryField(tables: readonly Watched[]): typeof r.queryField {
	const concerns = ({ table, action }: { table: string; action: TableAction }) =>
		tables.some((watched) =>
			typeof watched === 'string'
				? watched === table
				: watched.table === table && watched.on.includes(action)
		);
	return (name, config) => {
		const { resolve, ...field } = prepared(config);
		r.queryField(name, { ...field, resolve });
		const twin = {
			...field,
			subscribe: async function* ({
				signal,
				...params
			}: Parameters<typeof resolve>[0] & { signal: AbortSignal }) {
				let changed = true;
				let wake: (() => void) | undefined;
				const stop = instanceSignals.listen('tableChanged', (change) => {
					if (!concerns(change)) return;
					changed = true;
					wake?.();
				});
				signal.addEventListener('abort', () => wake?.());
				try {
					while (!signal.aborted) {
						if (!changed) {
							await new Promise<void>((resolved) => (wake = resolved));
							await new Promise((resolved) => setTimeout(resolved, LIVE_DEBOUNCE_MS));
							continue;
						}
						changed = false;
						const context = apiContext(params.context.event);
						yield await resolve({ ...params, context });
					}
				} finally {
					stop();
				}
			}
		};
		// TYPE-SAFETY-EXCEPTION: the field's own answers, whose type rumble words differently for a
		// query and a subscription
		r.subscriptionField(name, twin as never);
	};
}
