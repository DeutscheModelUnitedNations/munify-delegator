import * as Sentry from '@sentry/sveltekit';
import { sentryDataCollection } from '#lib/sentryDataCollection';
import { graphqlLogger, logger } from '#lib/logger';
import {
	sequence,
	type Handle,
	type HandleServerError,
	type ServerInit
} from '@sveltejs/kit/hooks';

import { oidcHandle, userInfoHandle } from '#api/services/oidc/OIDC';
import { routePath } from '#api/services/oidc/routeAccess';
import { isIndexablePath } from '#api/services/seo/indexing';
import { paraglideMiddleware } from '#lib/paraglide/server';
import { impersonationHandle } from '#api/handlers/user/userPermissions';
import { localeOfRequest, runWithLocale } from '#api/services/requestLocale';
import { createDatabaseOutageHandle, createRequestFailureLog } from '#api/services/requestFailure';
import { building } from '$app/env';
import { startScanQueue } from '#api/handlers/postalScan/scanQueue';
import { resumeLinkWorker } from '#api/handlers/chaseLink/linkWorker';
import { LINK_TOKEN_HEADER } from '#api/handlers/chaseLink/linkAuth';
import { isLinkCall } from '#api/handlers/chaseLink/linkCaller';
import { NODE_ENV, SENTRY_DSN, SENTRY_SEND_DEFAULT_PII } from '$app/env/private';
import { PUBLIC_VERSION } from '$app/env/public';

// Initialize Sentry (only if DSN provided and not building)
if (!building && SENTRY_DSN) {
	Sentry.init({
		dsn: SENTRY_DSN,
		environment: NODE_ENV,
		release: PUBLIC_VERSION, // the release tag (`VERSION` in the Dockerfile)
		tracesSampleRate: 0, // Bugsink doesn't support tracing
		// The SvelteKit SDK registers its own OpenTelemetry tracer provider by default, which would
		// compete with ours (`src/instrumentation.server.ts`). Without it, Sentry keeps its scopes
		// apart per request through AsyncLocalStorage all the same.
		enableOpenTelemetrySetup: false,
		dataCollection: sentryDataCollection(SENTRY_SEND_DEFAULT_PII ?? false),
		// Every `logger.error` becomes an issue; Bugsink takes no logs, so nothing else is sent.
		integrations: [Sentry.pinoIntegration({ error: { levels: ['error'] }, log: { levels: [] } })]
	});
	Sentry.pinoIntegration.untrackLogger(graphqlLogger);
}

// Picks the CHASE link up again (`docs/plans/chase-link.md`) and takes in scans that were delivered;
// never in the way of starting.
export const init: ServerInit = async () => {
	if (building) return;
	// The whole API first: rumble builds its schema with the first change announced to it, from
	// whatever has been declared by then, and a write can come before the first GraphQL request.
	await import('#api/handlers/register');
	await resumeLinkWorker().catch((error) => logger.error('Resuming the CHASE link failed', error));
	startScanQueue();
};

// creating a handle to use the paraglide middleware
const localisedHandle: Handle = ({ event, resolve }) =>
	paraglideMiddleware(event.request, ({ request: localizedRequest, locale }) => {
		const render = () =>
			resolve(event, {
				transformPageChunk: ({ html }) => {
					return (
						html
							.replace('%lang%', locale)
							// Every locale the app speaks is written left to right
							.replace('%paraglide.textDirection%', 'ltr')
					);
				}
			});

		// API calls carry no locale in their path; the client names its own in a header.
		const requested = localeOfRequest(localizedRequest);
		return requested && requested !== locale
			? runWithLocale({ locale: requested, fn: render })
			: render();
	});

/** Scanners upload gigabytes here, which are passed on as they come in (`#api/handlers/postalScan/webdav`). */
const SCAN_ROUTE = '/api/scans/[...path]';

// Paraglide clones the request, and what is not read of a clone is kept in memory: all of an upload.
// Scanners are answered nothing in words anyway.
const paraglideHandle: Handle = (input) =>
	input.event.route.id === SCAN_ROUTE ? input.resolve(input.event) : localisedHandle(input);

const requestFailed = createRequestFailureLog();
/**
 * An error the app's own code threw while answering a request (a hook, a load, an endpoint) as one
 * log line, which `pinoIntegration` makes the Sentry issue. Sentry's own `handleErrorWithSentry`
 * would capture it as well and print it through `console.error`, outside the JSON log. Errors
 * thrown with `error(...)`, SvelteKit's 404s and validation failures are expected and stay out.
 * While Postgres cannot be reached, one report stands for every request that fails for it
 * (`#api/services/requestFailure`).
 */
export const handleError: HandleServerError = ({ error, event, kind }) => {
	if (kind !== 'unknown') return;
	requestFailed({ error, method: event.request.method, route: event.route.id ?? undefined });
};
// The linked CHASE calls with a token of its own instead of a session; whether it grants the
// `chase` role is checked once here, and the context hands it on as that role.
const linkHandle: Handle = async ({ event, resolve }) => {
	const token = event.request.headers.get(LINK_TOKEN_HEADER);
	if (token) event.locals.linkCaller = await isLinkCall(token);
	return resolve(event);
};

/**
 * Keeps search engines to the public pages (`docs/architecture/seo.md`): everything else - pages
 * behind a login, token links, APIs - is answered `noindex`, which, unlike robots.txt, also keeps
 * out a URL that is linked from elsewhere.
 */
const robotsHandle: Handle = ({ event, resolve }) => {
	if (!isIndexablePath(routePath(event.url))) {
		event.setHeaders({ 'x-robots-tag': 'noindex, nofollow' });
	}
	return resolve(event);
};

export const handle: Handle = sequence(
	Sentry.sentryHandle(),
	// a database outage is answered 503 and reported once, not once per request by `sentryHandle`
	createDatabaseOutageHandle(requestFailed),
	robotsHandle,
	linkHandle,
	// Protects the authenticated routes, serves both callback routes and puts the validated session
	// on `event.locals.oidc`. Everything auth-related used to be spread across route loads.
	oidcHandle,
	userInfoHandle,
	impersonationHandle,
	paraglideHandle
);
