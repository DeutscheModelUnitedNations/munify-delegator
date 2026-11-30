import { describe, expect, it } from 'vitest';
import { teamRoutes } from '#lib/data/teamRoutes';
import type { TeamAccess } from '#lib/helpers/teamAccess';
import { nav } from '#lib/docs/nav';
import { manualPages } from './manual';
import { findTeamPages, teamPageAnswer, teamPageEntries, type TeamPageEntry } from './teamPages';

const care: TeamAccess = { isAdmin: false, roles: ['PARTICIPANT_CARE'] };
const reviewer: TeamAccess = { isAdmin: false, roles: ['REVIEWER'] };

function entries(access = care) {
	return teamPageEntries({ routes: teamRoutes, access });
}

function byPage(list: TeamPageEntry[], page: string) {
	const entry = list.find((candidate) => candidate.page === page);
	if (!entry) throw new Error(`no page ${page}`);
	return entry;
}

const location = {
	origin: 'https://delegator.example.org',
	localize: (path: string) => path
};

describe('teamPageEntries', () => {
	it('lists every team page with its manual section', () => {
		const list = entries();
		expect(list.map((entry) => entry.page)).toEqual(teamRoutes.map((route) => route.id));
		expect(byPage(list, 'payments')).toMatchObject({
			path: 'team/payments',
			manual: 'user-manual/team/formalities#payments'
		});
		// Its help button opens the participants' page; the team's explains it to the team
		expect(byPage(list, 'paperHub').manual).toBe('user-manual/team/paper-hub');
	});

	it('says which pages the roles open, as the navigation does', () => {
		const forCare = entries(care);
		expect(byPage(forCare, 'payments').mayOpen).toBe(true);
		expect(byPage(forCare, 'aiAccess').mayOpen).toBe(false);
		expect(byPage(forCare, 'paperHub').mayOpen).toBe(true);
		const forReviewer = entries(reviewer);
		expect(byPage(forReviewer, 'payments').mayOpen).toBe(false);
		expect(byPage(forReviewer, 'paperHub').mayOpen).toBe(true);
		expect(byPage(forReviewer, 'messages').mayOpen).toBe(true);
		const forAdmin = entries({ isAdmin: true, roles: [] });
		expect(forAdmin.every((entry) => entry.mayOpen)).toBe(true);
	});

	it('leaves access open without a conference', () => {
		const list = teamPageEntries({ routes: teamRoutes, access: undefined });
		expect(list.every((entry) => entry.mayOpen === undefined)).toBe(true);
	});

	it('names only manual sections that exist', () => {
		const sources = import.meta.glob<string>('/docs/de/**/*.md', {
			query: '?raw',
			import: 'default',
			eager: true
		});
		const pages = manualPages({
			sources,
			slugs: nav.pageSlugs,
			locale: 'de',
			baseLocale: 'de',
			location: { origin: location.origin, docsPath: '/docs' }
		});
		for (const entry of entries()) {
			if (!entry.manual) continue;
			const [slug, section] = entry.manual.split('#');
			const page = pages.find((candidate) => candidate.page === slug);
			expect(page, entry.manual).toBeDefined();
			if (section) {
				expect(
					page?.sections.map((candidate) => candidate.id),
					entry.manual
				).toContain(section);
			}
		}
	});
});

describe('findTeamPages', () => {
	const first = (query: string) => findTeamPages({ entries: entries(), query, limit: 5 })[0]?.page;

	it('finds a page by its title or keywords, in German and English', () => {
		expect(first('Zahlungen bestätigen')).toBe('payments');
		expect(first('payment')).toBe('payments');
		expect(first('Warteliste')).toBe('waitingList');
		expect(first('waiting list')).toBe('waitingList');
		expect(first('Sitzplanung')).toBe('seatPlanning');
		expect(first('Umfrage')).toBe('survey');
		expect(first('KI Assistent')).toBe('aiAccess');
	});

	it('answers nothing for words no page has', () => {
		expect(findTeamPages({ entries: entries(), query: 'Raumschiff', limit: 5 })).toEqual([]);
	});

	it('answers every page in navigation order without a query', () => {
		expect(findTeamPages({ entries: entries(), query: undefined, limit: 5 })).toHaveLength(
			teamRoutes.length
		);
		expect(findTeamPages({ entries: entries(), query: 'und die', limit: 5 })).toHaveLength(
			teamRoutes.length
		);
	});

	it('ranks a page the caller may open first among equally good ones', () => {
		const list = entries(care);
		const open = { ...byPage(list, 'payments'), page: 'a', mayOpen: false };
		const closed = { ...byPage(list, 'payments'), page: 'b', mayOpen: true };
		expect(
			findTeamPages({ entries: [open, closed], query: 'Zahlung', limit: 2 }).map((e) => e.page)
		).toEqual(['b', 'a']);
	});
});

describe('teamPageAnswer', () => {
	const payments = byPage(entries(), 'payments');

	it('links the page in the conference and its manual section', () => {
		expect(teamPageAnswer({ entry: payments, conferenceId: 'c1', location })).toMatchObject({
			page: 'payments',
			path: 'team/payments',
			url: 'https://delegator.example.org/dashboard/c1/team/payments',
			mayOpen: true,
			manual: {
				page: 'user-manual/team/formalities',
				section: 'payments',
				url: 'https://delegator.example.org/docs/user-manual/team/formalities#payments'
			}
		});
	});

	it('answers only the path without a conference, localized links otherwise', () => {
		expect(
			teamPageAnswer({ entry: payments, conferenceId: undefined, location }).url
		).toBeUndefined();
		const english = teamPageAnswer({
			entry: payments,
			conferenceId: 'c1',
			location: { ...location, localize: (path) => `/en${path}` }
		});
		expect(english.url).toBe('https://delegator.example.org/en/dashboard/c1/team/payments');
		expect(english.manual?.url).toBe(
			'https://delegator.example.org/en/docs/user-manual/team/formalities#payments'
		);
	});
});
