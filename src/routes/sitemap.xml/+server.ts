import { db } from '#api/db/db';
import { publicConference } from '#api/services/authHelper/rules';
import { conferencePages, manualPages, sitemapXml } from '#api/services/seo/sitemap';
import { manualSources } from '#lib/docs/content.server';
import { nav } from '#lib/docs/nav';
import { locales } from '#lib/paraglide/runtime';
import { isCategory } from '@deutschemodelunitednations/docs-kit';
import type { RequestHandler } from './$types';

/**
 * The pages search engines may index (`docs/architecture/seo.md`). Conferences are listed while
 * they are public: the same states in which anyone, signed in or not, may read them
 * (`publicConference`, the anonymous reader's rule), so the sitemap names no page a crawler
 * could not open.
 */
export const GET: RequestHandler = async ({ url }) => {
	const conferences = await db.query.conference.findMany({
		where: publicConference,
		columns: { id: true, updatedAt: true },
		orderBy: { startConference: 'asc' }
	});
	const pages = [
		{ path: '/', locales },
		{ path: '/dashboard', locales },
		...manualPages({
			pageSlugs: nav.pageSlugs,
			categorySlugs: nav.entries.filter(isCategory).map((category) => category.slug),
			sources: manualSources
		}),
		...conferences.flatMap(conferencePages)
	];
	return new Response(sitemapXml({ origin: url.origin, pages }), {
		headers: {
			'content-type': 'application/xml; charset=utf-8',
			'cache-control': 'public, max-age=3600'
		}
	});
};
