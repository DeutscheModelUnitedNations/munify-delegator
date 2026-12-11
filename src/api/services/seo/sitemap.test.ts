import { describe, expect, test } from 'vitest';
import { conferencePages, manualPages, sitemapXml } from './sitemap';

describe('sitemapXml', () => {
	const xml = sitemapXml({
		origin: 'https://delegator.example',
		pages: [
			{ path: '/', locales: ['de', 'en'] },
			{ path: '/docs/only-german', locales: ['de'], lastModified: new Date('2026-05-01T10:00:00Z') }
		]
	});

	test('lists every page once per locale, English under /en', () => {
		expect(xml).toContain('<loc>https://delegator.example/</loc>');
		expect(xml).toContain('<loc>https://delegator.example/en/</loc>');
		expect(xml).toContain('<loc>https://delegator.example/docs/only-german</loc>');
		expect(xml).not.toContain('/en/docs/only-german');
	});

	test('links translations and names German as x-default', () => {
		expect(xml).toContain('hreflang="en" href="https://delegator.example/en/"');
		expect(xml).toContain('hreflang="x-default" href="https://delegator.example/"');
	});

	test('adds lastmod where known and no alternates to a page in one locale', () => {
		expect(xml).toContain(
			'<url><loc>https://delegator.example/docs/only-german</loc><lastmod>2026-05-01T10:00:00.000Z</lastmod></url>'
		);
	});

	test('escapes XML in URLs', () => {
		const escaped = sitemapXml({
			origin: 'https://delegator.example',
			pages: [{ path: '/docs/a&b', locales: ['de'] }]
		});
		expect(escaped).toContain('/docs/a&amp;b');
	});
});

describe('manualPages', () => {
	test('lists a page only in the locales it is written in', () => {
		const pages = manualPages({
			pageSlugs: ['both', 'german', 'nowhere'],
			categorySlugs: ['category'],
			sources: { '/docs/de/both.md': '', '/docs/en/both.md': '', '/docs/de/german.md': '' }
		});
		expect(pages).toEqual([
			{ path: '/docs/both', locales: ['en', 'de'] },
			{ path: '/docs/german', locales: ['de'] },
			{ path: '/docs/category', locales: ['en', 'de'] }
		]);
	});
});

describe('conferencePages', () => {
	test("gives a conference's overview and seats", () => {
		const updatedAt = new Date('2026-01-01T00:00:00Z');
		expect(conferencePages({ id: 'c1', updatedAt }).map((page) => page.path)).toEqual([
			'/dashboard/c1',
			'/dashboard/c1/seats'
		]);
		expect(conferencePages({ id: 'c1', updatedAt: null })[0].lastModified).toBeUndefined();
	});
});
