import { test, expect } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { E2E_GUIDE, E2E_GUIDE_TEXT } from '../seed/guide';
import { graphql, type GraphQLResult } from '../support/graphql';

// The preparation guide (src/api/handlers/guidePage/, guideOutline/, docs/plans/guide.md): pages
// are written by `editGuide` (project management, content lead) of a conference they reach, shared
// scopes reach only conferences of a series, and readers get their part of the published sidebar
// through `myGuide`, once the guide is published and the roles are released.

const codeOf = (result: GraphQLResult) => result.errors?.[0]?.extensions?.code;

async function signedIn(browser: import('@playwright/test').Browser, id: string) {
	const page = await (await browser.newContext()).newPage();
	await loginAs(page, fixedTestUser(id));
	return page;
}

const g = E2E_GUIDE;

const MY_GUIDE = `query ($c: ID!, $previewAs: GuidePreviewAudience) {
	myGuide(conferenceId: $c, previewAs: $previewAs) {
		preview
		sections { key title entries { key pageId title } }
	}
}`;

const READER_PAGE = `query ($c: ID!, $p: ID!) {
	guideReaderPage(conferenceId: $c, pageId: $p) { title content previous { pageId } next { pageId } }
}`;

const CREATE = `mutation ($c: ID!, $title: String!, $scope: GuideScopeKind!, $markdown: String) {
	createGuidePage(conferenceId: $c, title: $title, scope: $scope, markdown: $markdown) { id scope }
}`;

const UPDATE = `mutation ($id: ID!, $title: String) {
	updateGuidePageDraft(id: $id, title: $title) { id title }
}`;

const LIBRARY = `query ($c: ID!) { guideLibrary(conferenceId: $c) { id } }`;
const SCOPED_LIBRARY = `query ($c: ID!) { guideLibrary(conferenceId: $c) { id scope publishedScope } }`;

test.describe('guide pages', () => {
	test('the content lead creates pages, a reviewer may not', async ({ browser }) => {
		const lead = await signedIn(browser, g.people.contentLeadA);
		const created = await graphql({
			page: lead,
			query: CREATE,
			variables: {
				c: g.conferenceA,
				title: 'E2E created by the lead',
				scope: 'SERIES',
				markdown: '## Hallo\n\nText'
			},
			locale: 'en'
		});
		expect(created.errors, JSON.stringify(created)).toBeUndefined();
		expect((created.data?.createGuidePage as { scope: string }).scope).toBe('SERIES');

		const reviewer = await signedIn(browser, g.people.reviewerA);
		const refused = await graphql({
			page: reviewer,
			query: CREATE,
			variables: {
				c: g.conferenceA,
				title: 'E2E created by a reviewer',
				scope: 'CONFERENCE'
			},
			locale: 'en'
		});
		expect(codeOf(refused), JSON.stringify(refused)).toBe('FORBIDDEN');
		expect(
			codeOf(
				await graphql({
					page: reviewer,
					query: LIBRARY,
					variables: { c: g.conferenceA },
					locale: 'en'
				})
			)
		).toBe('FORBIDDEN');
	});

	test('a shared page is edited by the guide team of every conference it reaches', async ({
		browser
	}) => {
		const leadB = await signedIn(browser, g.people.contentLeadB);
		const library = await graphql({
			page: leadB,
			query: LIBRARY,
			variables: { c: g.conferenceB },
			locale: 'en'
		});
		const ids = (library.data?.guideLibrary as { id: string }[]).map((page) => page.id);
		expect(ids).toContain(g.pages.everywhere);
		expect(ids).not.toContain(g.pages.own);

		const renamed = await graphql({
			page: leadB,
			query: UPDATE,
			variables: {
				id: g.pages.everywhere,
				title: 'Shared everywhere'
			},
			locale: 'en'
		});
		expect(renamed.errors, JSON.stringify(renamed)).toBeUndefined();
		const refused = await graphql({
			page: leadB,
			query: UPDATE,
			variables: { id: g.pages.own, title: 'Taken over' },
			locale: 'en'
		});
		expect(codeOf(refused)).toBe('NOT_FOUND');
	});

	test('shared pages never reach a conference without a series', async ({ browser }) => {
		const leadC = await signedIn(browser, g.people.contentLeadC);
		// other specs create conference pages in C (guide-outline-tools), so only shared ones count
		const library = await graphql({
			page: leadC,
			query: SCOPED_LIBRARY,
			variables: { c: g.conferenceC },
			locale: 'en'
		});
		const shared = (
			library.data?.guideLibrary as { scope: string; publishedScope: string | null }[]
		).filter(
			(page) =>
				page.scope !== 'CONFERENCE' || (page.publishedScope ?? 'CONFERENCE') !== 'CONFERENCE'
		);
		expect(shared).toEqual([]);
		expect(
			codeOf(
				await graphql({
					page: leadC,
					query: UPDATE,
					variables: { id: g.pages.everywhere, title: 'x' },
					locale: 'en'
				})
			)
		).toBe('NOT_FOUND');
		const sharedCreate = await graphql({
			page: leadC,
			query: CREATE,
			variables: {
				c: g.conferenceC,
				title: 'E2E created without a series',
				scope: 'EVERYWHERE'
			},
			locale: 'en'
		});
		expect(codeOf(sharedCreate)).toBe('INVALID_INPUT');
	});
});

test.describe('reading the guide', () => {
	test('a delegate reads their committee and what is for everyone', async ({ browser }) => {
		const delegate = await signedIn(browser, g.people.delegateA);
		const result = await graphql({
			page: delegate,
			query: MY_GUIDE,
			variables: { c: g.conferenceA },
			locale: 'en'
		});
		expect(result.errors, JSON.stringify(result)).toBeUndefined();
		const guide = result.data?.myGuide as {
			preview: boolean;
			sections: { title: string; entries: { pageId: string }[] }[];
		};
		expect(guide.preview).toBe(false);
		expect(guide.sections.map((section) => section.title)).toEqual(['Start', 'Guide Committee']);

		const page = await graphql({
			page: delegate,
			query: READER_PAGE,
			variables: { c: g.conferenceA, p: g.pages.committee },
			locale: 'en'
		});
		const read = page.data?.guideReaderPage as {
			content: { content: { content: { text: string }[] }[] };
			previous: { pageId: string } | null;
		};
		// placeholders filled for the reader
		expect(read.content.content[0].content[0].text).toBe(
			E2E_GUIDE_TEXT.replace('{{Konferenz}}', 'E2E Guide A').replace(
				'{{Gremium}}',
				'Guide Committee'
			)
		);
		expect(read.previous?.pageId).toBe(g.pages.everywhere);

		// the NSA section and pages in no sidebar are not theirs
		for (const pageId of [g.pages.own, g.pages.hidden]) {
			const other = await graphql({
				page: delegate,
				query: READER_PAGE,
				variables: { c: g.conferenceA, p: pageId },
				locale: 'en'
			});
			expect(other.data?.guideReaderPage).toBeNull();
		}
	});

	test('the guide stays open while the delegate moves through its pages', async ({ browser }) => {
		// a live update once linked the keyless guide to null in the cache: the next page read
		// "not yet available" until a reload (src/lib/api/cacheUpdates.ts)
		const delegate = await signedIn(browser, g.people.delegateA);
		await delegate.goto(`/dashboard/${g.conferenceA}/guide`);
		const links = delegate.locator('aside').getByTestId('guide-sidebar').getByRole('link');
		await expect(links.first()).toBeVisible();
		await links.nth(1).click();
		await expect(delegate).toHaveURL(new RegExp(`/guide/${g.pages.committee}`));
		await expect(delegate.getByTestId('guide-page')).toBeVisible();
		await links.first().click();
		await expect(delegate).toHaveURL(new RegExp(`/guide/${g.pages.everywhere}`));
		await expect(delegate.getByTestId('guide-page')).toBeVisible();
	});

	test('only the team previews another reader', async ({ browser }) => {
		const delegate = await signedIn(browser, g.people.delegateA);
		const refused = await graphql({
			page: delegate,
			query: MY_GUIDE,
			variables: { c: g.conferenceA, previewAs: 'SUPERVISOR' },
			locale: 'en'
		});
		expect(codeOf(refused)).toBe('FORBIDDEN');

		const reviewer = await signedIn(browser, g.people.reviewerA);
		const preview = await graphql({
			page: reviewer,
			query: MY_GUIDE,
			variables: {
				c: g.conferenceA,
				previewAs: 'NON_STATE_ACTOR'
			},
			locale: 'en'
		});
		const sections = (
			preview.data?.myGuide as { sections: { title: string; entries: { pageId: string }[] }[] }
		).sections;
		// non-state actors get every committee's topics in the overview, not a committee section
		expect(sections.map((section) => section.title)).toEqual(['Start', 'For NSAs', 'All topics']);
		expect(sections[2].entries.map((entry) => entry.pageId)).toEqual([g.pages.committee]);

		// supervisors keep the committee sections and get the overview only when it names them
		const supervisor = await graphql({
			page: reviewer,
			query: MY_GUIDE,
			variables: { c: g.conferenceA, previewAs: 'SUPERVISOR' },
			locale: 'en'
		});
		const supervisorTitles = (
			supervisor.data?.myGuide as { sections: { title: string }[] }
		).sections.map((section) => section.title);
		expect(supervisorTitles).toContain('Guide Committee');
		expect(supervisorTitles).not.toContain('All topics');
	});

	test('a conference that has not published its guide shows readers nothing', async ({
		browser
	}) => {
		const leadB = await signedIn(browser, g.people.contentLeadB);
		// the team always reads it (preview), even before
		const team = await graphql({
			page: leadB,
			query: MY_GUIDE,
			variables: { c: g.conferenceB },
			locale: 'en'
		});
		expect((team.data?.myGuide as { preview: boolean } | null)?.preview).toBe(false);

		const delegate = await signedIn(browser, g.people.delegateA);
		const other = await graphql({
			page: delegate,
			query: MY_GUIDE,
			variables: { c: g.conferenceB },
			locale: 'en'
		});
		expect(other.data?.myGuide).toBeNull();
	});
});
