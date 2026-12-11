import { describe, expect, test } from 'vitest';
import { isIndexablePath, robotsTxt } from './indexing';

describe('isIndexablePath', () => {
	test.each(['/', '/dashboard', '/dashboard/', '/docs', '/docs/user-manual/introduction'])(
		'indexes the public page %s',
		(path) => expect(isIndexablePath(path)).toBe(true)
	);

	test.each(['/dashboard/abc123', '/dashboard/abc123/seats', '/dashboard/abc123/seats/'])(
		"indexes a conference's public page %s",
		(path) => expect(isIndexablePath(path)).toBe(true)
	);

	test.each([
		'/dashboard/abc123/team/participants',
		'/dashboard/abc123/paperhub',
		'/dashboard/create',
		'/dashboard/chase-link',
		'/dashboard/conference-request',
		'/dashboard/slack-workspaces',
		'/my-account',
		'/registration/abc123',
		'/auth/error',
		'/vc/eyJhbGciOi',
		'/validateCertificate/eyJhbGciOi',
		'/id/ABC',
		'/calendar/token.ics',
		'/unsubscribe',
		'/api/graphql',
		'/mcp',
		'/login',
		'/robots.txt',
		'/sitemap.xml'
	])('keeps %s out of the index', (path) => expect(isIndexablePath(path)).toBe(false));
});

describe('robotsTxt', () => {
	const txt = robotsTxt({ origin: 'https://delegator.example' });

	test('points at the sitemap on the given origin', () => {
		expect(txt).toContain('Sitemap: https://delegator.example/sitemap.xml');
	});

	test('disallows nothing, so crawlers see the noindex header of private pages', () => {
		expect(txt).not.toMatch(/^Disallow: \S/m);
		expect(txt).toContain('Allow: /');
	});
});
