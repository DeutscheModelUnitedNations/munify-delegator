import * as Sentry from '@sentry/sveltekit';
import { sentryDataCollection } from '#lib/sentryDataCollection';
import { clientErrorHandler, clientNoiseFilter, probeAsset, releaseState } from '#lib/sentryNoise';
// Notes the address the document was loaded with, before the router can change it
import '#lib/state/entryPath';
import { forwardErrors, logger } from '#lib/logger';
import { isSurfacedRefusal } from '#lib/api/mutationErrorToast';
import type { HandleClientError } from '@sveltejs/kit/hooks';
import { building } from '$app/env';
import { updated } from '$app/state';
import { PUBLIC_SENTRY_DSN, PUBLIC_SENTRY_SEND_DEFAULT_PII, PUBLIC_VERSION } from '$app/env/public';

// What tells a tab on an outdated build, or an import that failed on the way, from a broken one
const staleBuildChecks = {
	release: () => releaseState({ check: () => updated.check(), probe: probeAsset }),
	probe: probeAsset,
	warn: (message: string, error: unknown) => logger.warn(message, error)
};

if (!building && PUBLIC_SENTRY_DSN) {
	// Unhandled rejections (an uncaught lazy import) reach `beforeSend` without `handleError`
	const dropNoise = clientNoiseFilter(staleBuildChecks);
	Sentry.init({
		dsn: PUBLIC_SENTRY_DSN,
		environment: import.meta.env.MODE,
		release: PUBLIC_VERSION, // the release tag (`VERSION` in the Dockerfile)
		tracesSampleRate: 0, // Bugsink doesn't support tracing
		dataCollection: sentryDataCollection(PUBLIC_SENTRY_SEND_DEFAULT_PII ?? false),
		// a refused mutation the person was shown is an answer, not a fault (`isSurfacedRefusal`)
		beforeSend: (event, hint) =>
			isSurfacedRefusal(hint.originalException) ? null : dropNoise(event, hint)
	});

	// Every `logger.error` in the browser becomes an issue, as on the server.
	forwardErrors(({ message, error, fields }) => {
		const extra = { ...fields, logMessage: message };
		if (error) Sentry.captureException(error, { extra });
		else Sentry.captureMessage(message, { level: 'error', extra });
	});
}

// A mutation the API refused was toasted already; a caller need not catch it just to stay quiet.
if (!building) {
	window.addEventListener('unhandledrejection', (event) => {
		if (isSurfacedRefusal(event.reason)) event.preventDefault();
	});
}

// Failed connections and tabs on an outdated build are logged, not reported (`clientErrorHandler`).
export const handleError: HandleClientError = clientErrorHandler({
	report: Sentry.handleErrorWithSentry<HandleClientError>(),
	...staleBuildChecks
});
