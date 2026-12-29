import { error } from '@sveltejs/kit';
import { z } from 'zod';
import { getRequestEvent, query } from '$app/server';
import { r } from '#api/handlers/register';
import { apiContext, type ApiContext } from '#api/rumble';

const graphqlRequestSchema = z.object({
	query: z.string(),
	variables: z.record(z.string(), z.any()).optional()
});

const contexts = new WeakMap<App.Locals, ApiContext>();

/**
 * One context for every operation a page render runs, so the caller's facts, which the abilities
 * are built from, are loaded once and not by each of the few dozen operations at once. Every remote
 * call sees its own copy of the request event, but they all share its `locals`. SSR only reads, so
 * no operation needs the facts loaded again after a write.
 */
function sharedContext(event: ReturnType<typeof getRequestEvent>) {
	const known = contexts.get(event.locals);
	if (known) return known;
	const context = apiContext(event);
	contexts.set(event.locals, context);
	return context;
}

/**
 * Executes an operation in-process for the urql client during SSR (`ssrExchange` in
 * `#lib/api/client.ts`). It is a remote function only so that the server-side client can reach the
 * schema without an HTTP round trip; it is never meant to be called over HTTP, and refuses to be:
 * SvelteKit serves every `query` remote function as a `GET` endpoint, which would execute any
 * document a browser sends - mutations included, carried by a plain link with the visitor's
 * cookies - past the CSRF check `/api/graphql` has.
 */
export const graphqlOperation = query(graphqlRequestSchema, async (request) => {
	const requestEvent = getRequestEvent();
	if (requestEvent.isRemoteRequest) error(404, 'Not found');

	return r.execute(request, sharedContext(requestEvent));
});
