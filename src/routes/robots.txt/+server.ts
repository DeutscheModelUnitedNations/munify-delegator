import { robotsTxt } from '#api/services/seo/indexing';
import type { RequestHandler } from './$types';

/** Built per request so its `Sitemap:` line names the origin the app is served from. */
export const GET: RequestHandler = ({ url }) =>
	new Response(robotsTxt({ origin: url.origin }), {
		headers: {
			'content-type': 'text/plain; charset=utf-8',
			'cache-control': 'public, max-age=3600'
		}
	});
