import type { RequestHandler } from './$types';
import { r } from '#api/handlers/register';

/**
 * The API over HTTP. Subscriptions are server-sent events: each is one response streaming its
 * results, so any app process can serve it and changes fan out through Redis. Each one holds a
 * connection, which over HTTP/1.1 counts against the browser's six per host; production is served
 * over HTTP/2, which multiplexes them.
 */
const handle: RequestHandler = (event) => r.handle(event.request, event);

export { handle as GET, handle as POST, handle as OPTIONS };
