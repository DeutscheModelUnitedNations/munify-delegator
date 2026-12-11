import { test, expect } from '../support/test';
import { E2E_CONFERENCE_ID } from '../seed/seed';

// What search engines see (`docs/architecture/seo.md`): the public pages carry their texts,
// canonical and language links, the private ones are answered `noindex`. Reads only.

test('robots.txt blocks nothing and names the sitemap', async ({ request }) => {
	const res = await request.get('/robots.txt');
	expect(res.status()).toBe(200);
	const body = await res.text();
	// Blocked URLs never show crawlers their noindex header (docs/architecture/seo.md)
	expect(body).not.toMatch(/^Disallow: \S/m);
	expect(body).toMatch(/^Sitemap: https?:\/\/.+\/sitemap\.xml$/m);
});

test('the sitemap lists the manual and the public conference in both languages', async ({
	request
}) => {
	const res = await request.get('/sitemap.xml');
	expect(res.status()).toBe(200);
	expect(res.headers()['content-type']).toContain('xml');
	const body = await res.text();
	expect(body).toMatch(/<loc>[^<]*\/docs\/user-manual\/introduction<\/loc>/);
	expect(body).toMatch(/<loc>[^<]*\/en\/docs\/user-manual\/introduction<\/loc>/);
	expect(body).toContain(`/dashboard/${E2E_CONFERENCE_ID}</loc>`);
	expect(body).toContain(`/en/dashboard/${E2E_CONFERENCE_ID}/seats</loc>`);
});

test('the home page has its title, description, language links and site data', async ({ page }) => {
	const res = await page.goto('/');
	expect(res?.headers()['x-robots-tag']).toBeUndefined();
	await expect(page).toHaveTitle(/MUN-SH.*MUNBW.* – MUNify DELEGATOR$/);
	await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.{50,}/);
	await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute(
		'href',
		/\/en\/$/
	);
	await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveCount(1);
	const data = await page.locator('script[type="application/ld+json"]').allTextContents();
	expect(data.map((json) => JSON.parse(json)['@type'])).toEqual(['WebSite', 'Organization']);
});

test('a public conference page describes the conference as an event', async ({ page }) => {
	await page.goto(`/en/dashboard/${E2E_CONFERENCE_ID}`);
	await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
	await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
		'href',
		new RegExp(`/en/dashboard/${E2E_CONFERENCE_ID}$`)
	);
	const [event] = (await page.locator('script[type="application/ld+json"]').allTextContents()).map(
		(json) => JSON.parse(json)
	);
	expect(event).toMatchObject({ '@type': 'Event', offers: { '@type': 'Offer' } });
});

// Pages behind a login answer a visitor with the provider's redirect, which nothing indexes;
// signed in, they carry the header like these.
test('private pages, token links and APIs are answered noindex', async ({ request }) => {
	for (const path of ['/unsubscribe', '/auth/error', '/vc/x', '/api/health']) {
		const res = await request.get(path, { maxRedirects: 0 });
		expect(res.headers()['x-robots-tag'], path).toBe('noindex, nofollow');
	}
});
