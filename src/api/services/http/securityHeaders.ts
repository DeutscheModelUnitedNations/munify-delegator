import type { Handle } from '@sveltejs/kit/hooks';

/**
 * The headers every answer carries besides the Content Security Policy (which SvelteKit writes for
 * pages, `csp` in `vite.config.ts`): what helmet sets by default, fitted to the app. `hsts` only
 * where the app is served over https (production); a browser would otherwise remember it for the
 * dev server's plain-http mode too.
 */
export function securityHeaders({ hsts }: { hsts: boolean }): Record<string, string> {
	return {
		// a type sniffed from the bytes could turn an uploaded file into a script
		'x-content-type-options': 'nosniff',
		// the CSP's frame-ancestors, for browsers that do not know it
		'x-frame-options': 'SAMEORIGIN',
		// links carry tokens in their path and query (invitations, calendar feeds, codes)
		'referrer-policy': 'strict-origin-when-cross-origin',
		// the scanners use the camera, the statistics fullscreen; nothing else is asked for
		'permissions-policy':
			'camera=(self), fullscreen=(self), geolocation=(), microphone=(), payment=(), usb=()',
		'cross-origin-opener-policy': 'same-origin',
		...(hsts ? { 'strict-transport-security': 'max-age=31536000; includeSubDomains' } : {})
	};
}

const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]']);

/** Whether a browser should be told to use https only: an https URL that is not this machine. */
export function wantsHsts(url: URL) {
	return url.protocol === 'https:' && !LOOPBACK.has(url.hostname);
}

/**
 * Puts `securityHeaders` on every answer the app makes, without replacing one a route set. HSTS
 * goes out only in production (`production`), for https URLs other than this machine.
 */
export function createSecurityHeadersHandle({ production }: { production: boolean }): Handle {
	const plain = Object.entries(securityHeaders({ hsts: false }));
	const secure = Object.entries(securityHeaders({ hsts: true }));
	return async ({ event, resolve }) => {
		const response = await resolve(event);
		const headers = production && wantsHsts(event.url) ? secure : plain;
		for (const [name, value] of headers) {
			if (response.headers.has(name)) continue;
			try {
				response.headers.set(name, value);
			} catch {
				// an answer passed through from elsewhere (a `fetch` response) has immutable headers
				return response;
			}
		}
		return response;
	};
}
