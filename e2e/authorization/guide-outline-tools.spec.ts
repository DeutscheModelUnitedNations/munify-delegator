import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { E2E_GUIDE } from '../seed/guide';
import { graphql, type GraphQLResult } from '../support/graphql';

// The guide sidebar change by change (src/api/handlers/guideOutline/guideOutlineTools.ts), as the
// MCP tools call it: `editGuide` of the conference only, pages and roles of that conference only,
// and a change naming the draft it saw (`expectedDraftUpdatedAt`) is refused once it moved on.
// Works on C, whose sidebar no other spec uses.

const codeOf = (result: GraphQLResult) => result.errors?.[0]?.extensions?.code;

async function signedIn(browser: import('@playwright/test').Browser, id: string) {
	const page = await (await browser.newContext()).newPage();
	await loginAs(page, fixedTestUser(id));
	return page;
}

const g = E2E_GUIDE;

type Change = { sectionId: string | null; draftUpdatedAt: string; draft: unknown };

const ADD_SECTION = `mutation ($c: ID!, $title: String!, $audience: GuideAudienceInput, $e: DateTime) {
	addGuideSection(conferenceId: $c, title: $title, audience: $audience, expectedDraftUpdatedAt: $e) {
		sectionId draftUpdatedAt draft
	}
}`;

const UPDATE_SECTION = `mutation ($c: ID!, $s: ID!, $title: String, $e: DateTime) {
	updateGuideSection(conferenceId: $c, sectionId: $s, title: $title, expectedDraftUpdatedAt: $e) {
		draftUpdatedAt
	}
}`;

const ADD_ENTRY = `mutation ($c: ID!, $s: ID!, $p: ID!, $audience: GuideAudienceInput) {
	addGuideEntry(conferenceId: $c, sectionId: $s, pageId: $p, audience: $audience) {
		draftUpdatedAt draft
	}
}`;

const CREATE_PAGE = `mutation ($c: ID!, $title: String!) {
	createGuidePage(conferenceId: $c, title: $title, scope: CONFERENCE) { id }
}`;

async function addSection(page: Page, title: string) {
	const result = await graphql({
		page,
		query: ADD_SECTION,
		variables: { c: g.conferenceC, title },
		locale: 'en'
	});
	expect(result.errors, JSON.stringify(result)).toBeUndefined();
	return result.data?.addGuideSection as Change;
}

test('the content lead changes the sidebar step by step; a reviewer may not', async ({
	browser
}) => {
	const lead = await signedIn(browser, g.people.contentLeadC);
	const section = await addSection(lead, 'E2E step by step');
	expect(section.sectionId).toBeTruthy();

	const created = await graphql({
		page: lead,
		query: CREATE_PAGE,
		variables: { c: g.conferenceC, title: 'E2E created for C' },
		locale: 'en'
	});
	const pageId = (created.data?.createGuidePage as { id: string }).id;
	const entry = await graphql({
		page: lead,
		query: ADD_ENTRY,
		variables: { c: g.conferenceC, s: section.sectionId, p: pageId },
		locale: 'en'
	});
	expect(entry.errors, JSON.stringify(entry)).toBeUndefined();
	expect(JSON.stringify((entry.data?.addGuideEntry as Change).draft)).toContain(pageId);

	const pending = await graphql({
		page: lead,
		query: `query ($c: ID!) { guidePendingChanges(conferenceId: $c) { sidebarChanged pages { id } } }`,
		variables: { c: g.conferenceC },
		locale: 'en'
	});
	expect(pending.data?.guidePendingChanges).toMatchObject({
		sidebarChanged: true,
		pages: expect.arrayContaining([{ id: pageId }])
	});

	// the reviewer of another conference's team, and in their own conference without editGuide
	const reviewer = await signedIn(browser, g.people.reviewerA);
	for (const conferenceId of [g.conferenceA, g.conferenceC]) {
		const refused = await graphql({
			page: reviewer,
			query: ADD_SECTION,
			variables: { c: conferenceId, title: 'Not mine' },
			locale: 'en'
		});
		expect(codeOf(refused), JSON.stringify(refused)).toBe('FORBIDDEN');
	}
	const views = await graphql({
		page: reviewer,
		query: `query ($c: ID!) { guideVisibility(conferenceId: $c) { rows { key } } }`,
		variables: { c: g.conferenceA },
		locale: 'en'
	});
	expect(codeOf(views)).toBe('FORBIDDEN');
});

test('pages and roles of another conference are refused', async ({ browser }) => {
	const lead = await signedIn(browser, g.people.contentLeadC);
	const section = await addSection(lead, 'E2E strangers');

	// a page of D, which does not reach C
	const page = await graphql({
		page: lead,
		query: ADD_ENTRY,
		variables: {
			c: g.conferenceC,
			s: section.sectionId,
			p: g.workspace.pages.start
		},
		locale: 'en'
	});
	expect(codeOf(page), JSON.stringify(page)).toBe('INVALID_INPUT');

	const role = await graphql({
		page: lead,
		query: ADD_SECTION,
		variables: {
			c: g.conferenceC,
			title: 'E2E for a stranger role',
			audience: { type: 'customRoles', roleIds: ['e2e-not-a-role-of-c'] }
		},
		locale: 'en'
	});
	expect(codeOf(role), JSON.stringify(role)).toBe('INVALID_INPUT');

	// a section that is not there
	const missing = await graphql({
		page: lead,
		query: UPDATE_SECTION,
		variables: {
			c: g.conferenceC,
			s: 'e2e-no-such-section',
			title: 'x'
		},
		locale: 'en'
	});
	expect(codeOf(missing)).toBe('NOT_FOUND');
});

test('a change naming a draft that moved on since is refused', async ({ browser }) => {
	const lead = await signedIn(browser, g.people.contentLeadC);
	const first = await addSection(lead, 'E2E seen');

	// someone else changes the draft in between
	const other = await addSection(lead, 'E2E meanwhile');
	expect(new Date(other.draftUpdatedAt).getTime()).toBeGreaterThan(
		new Date(first.draftUpdatedAt).getTime()
	);

	const stale = await graphql({
		page: lead,
		query: UPDATE_SECTION,
		variables: {
			c: g.conferenceC,
			s: first.sectionId,
			title: 'E2E renamed',
			e: first.draftUpdatedAt
		},
		locale: 'en'
	});
	expect(codeOf(stale), JSON.stringify(stale)).toBe('CONFLICT');

	const fresh = await graphql({
		page: lead,
		query: UPDATE_SECTION,
		variables: {
			c: g.conferenceC,
			s: first.sectionId,
			title: 'E2E renamed',
			e: other.draftUpdatedAt
		},
		locale: 'en'
	});
	expect(fresh.errors, JSON.stringify(fresh)).toBeUndefined();

	// the whole-outline write checks the same way
	const whole = await graphql({
		page: lead,
		query: `mutation ($c: ID!, $o: JSON!, $e: DateTime) {
			updateGuideOutlineDraft(conferenceId: $c, outline: $o, expectedDraftUpdatedAt: $e) { draftUpdatedAt }
		}`,
		variables: { c: g.conferenceC, o: { sections: [] }, e: other.draftUpdatedAt },
		locale: 'en'
	});
	expect(codeOf(whole), JSON.stringify(whole)).toBe('CONFLICT');
});

test('the topic overview switches on for the readers named, and only roles of the conference', async ({
	browser
}) => {
	const lead = await signedIn(browser, g.people.contentLeadC);
	const SET = `mutation ($c: ID!, $on: Boolean!, $title: String, $roles: [ID!], $sup: Boolean) {
		setGuideTopicOverview(conferenceId: $c, enabled: $on, title: $title, roleIds: $roles, supervisors: $sup) {
			draft
		}
	}`;
	const on = await graphql({
		page: lead,
		query: SET,
		variables: { c: g.conferenceC, on: true, title: 'E2E topics', sup: false },
		locale: 'en'
	});
	expect(on.errors, JSON.stringify(on)).toBeUndefined();
	expect((on.data?.setGuideTopicOverview as Change).draft).toMatchObject({
		topicOverview: {
			title: 'E2E topics',
			readers: { nonStateActors: true, supervisors: false, roleIds: [] }
		}
	});

	const stranger = await graphql({
		page: lead,
		query: SET,
		variables: {
			c: g.conferenceC,
			on: true,
			roles: ['e2e-not-a-role-of-c']
		},
		locale: 'en'
	});
	expect(codeOf(stranger), JSON.stringify(stranger)).toBe('INVALID_INPUT');

	const moved = await graphql({
		page: lead,
		query: `mutation ($c: ID!) { moveGuideSection(conferenceId: $c, topicOverview: true, position: 0) { draft } }`,
		variables: { c: g.conferenceC },
		locale: 'en'
	});
	expect(moved.errors, JSON.stringify(moved)).toBeUndefined();
	expect((moved.data?.moveGuideSection as Change).draft).toMatchObject({
		topicOverview: { position: 0 }
	});

	const off = await graphql({
		page: lead,
		query: SET,
		variables: { c: g.conferenceC, on: false },
		locale: 'en'
	});
	expect(JSON.stringify((off.data?.setGuideTopicOverview as Change).draft)).not.toContain(
		'topicOverview'
	);

	const reviewer = await signedIn(browser, g.people.reviewerA);
	expect(
		codeOf(
			await graphql({
				page: reviewer,
				query: SET,
				variables: { c: g.conferenceA, on: true },
				locale: 'en'
			})
		)
	).toBe('FORBIDDEN');
});
