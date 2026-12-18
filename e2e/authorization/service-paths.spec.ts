import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { announcementsFixture } from '../seed/announcements';
import { messagesFixture } from '../seed/messages';
import { E2E_GUIDE } from '../seed/guide';

// The paths that decide visibility in a service instead of through the abilities: the
// announcement feed, the guide's reader view, the chat contacts and the statistics. Each test asks
// the same people through the service path and through the ability-filtered tables, so the two
// cannot drift apart unnoticed: whoever the service shows something to has a part the abilities
// know of, and whoever the abilities keep out gets nothing from the service either. The fixtures
// are the other specs' (announcements, guide, messages); nothing here writes.

type GraphQLResult<T = Record<string, unknown>> = {
	data?: T | null;
	errors?: { message: string; extensions?: { code?: string } }[];
};

async function gql<T = Record<string, unknown>>(
	page: Page,
	query: string,
	variables: Record<string, unknown> = {}
) {
	const res = await page.request.post('/api/graphql', {
		headers: { 'x-locale': 'en' },
		data: { query, variables }
	});
	return (await res.json()) as GraphQLResult<T>;
}

const codeOf = (result: GraphQLResult) => result.errors?.[0]?.extensions?.code;

async function signedIn(
	browser: import('@playwright/test').Browser,
	user: Parameters<typeof fixedTestUser>
) {
	const page = await (await browser.newContext()).newPage();
	await loginAs(page, fixedTestUser(...user));
	return page;
}

/** The caller's part in a conference as the abilities see it: their participant and team rows. */
const PART = `query ($c: ID!, $u: ID!) {
	conferenceParticipants(where: { conferenceId: { eq: $c }, userId: { eq: $u } }) { id }
	teamMembers(where: { conferenceId: { eq: $c }, userId: { eq: $u } }) { id }
}`;
type Part = { conferenceParticipants: { id: string }[]; teamMembers: { id: string }[] };

async function partOf({
	page,
	conferenceId,
	userId
}: {
	page: Page;
	conferenceId: string;
	userId: string;
}) {
	const result = await gql<Part>(page, PART, { c: conferenceId, u: userId });
	expect(result.errors, JSON.stringify(result)).toBeUndefined();
	return {
		participant: (result.data?.conferenceParticipants.length ?? 0) > 0,
		team: (result.data?.teamMembers.length ?? 0) > 0
	};
}

test.describe('the announcement feed', () => {
	const fixture = announcementsFixture('auth');
	const other = announcementsFixture('ui');
	const FEED = `query ($c: ID!) { announcementFeed(conferenceId: $c) { id } }`;
	const ROWS = `query ($c: ID!) { announcements(where: { conferenceId: { eq: $c } }) { id } }`;

	test('shows something only to people with a part, and the rows only to the content roles', async ({
		browser
	}) => {
		test.setTimeout(120_000);
		const { people } = fixture;
		// who has a part the abilities know of, and who edits announcements (participant care)
		const expected: Record<string, { part: boolean; editor: boolean }> = {
			[people.anna.id]: { part: true, editor: false },
			[people.bert.id]: { part: true, editor: false },
			[people.supervisor.id]: { part: true, editor: false },
			[people.care.id]: { part: true, editor: true },
			[people.reviewer.id]: { part: true, editor: false },
			[people.member.id]: { part: true, editor: false },
			[people.outsider.id]: { part: false, editor: false }
		};
		for (const [userId, want] of Object.entries(expected)) {
			const page = await signedIn(browser, [userId, fixture.claims(userId)]);
			const part = await partOf({ page, conferenceId: fixture.conferenceId, userId });
			expect(part.participant || part.team, userId).toBe(want.part);

			const feed = await gql<{ announcementFeed: { id: string }[] }>(page, FEED, {
				c: fixture.conferenceId
			});
			expect(feed.errors, userId).toBeUndefined();
			// the service shows nothing to somebody the abilities give no part
			if (!want.part) expect(feed.data?.announcementFeed, userId).toEqual([]);
			else expect(feed.data?.announcementFeed.length, userId).toBeGreaterThan(0);

			const rows = await gql<{ announcements: { id: string }[] }>(page, ROWS, {
				c: fixture.conferenceId
			});
			expect((rows.data?.announcements.length ?? 0) > 0, userId).toBe(want.editor);

			// a part in one conference is none in the other, for either path
			const elsewhere = await partOf({ page, conferenceId: other.conferenceId, userId });
			expect(elsewhere, userId).toEqual({ participant: false, team: false });
			const otherFeed = await gql<{ announcementFeed: { id: string }[] }>(page, FEED, {
				c: other.conferenceId
			});
			expect(otherFeed.data?.announcementFeed, userId).toEqual([]);
			const otherRows = await gql<{ announcements: { id: string }[] }>(page, ROWS, {
				c: other.conferenceId
			});
			expect(otherRows.data?.announcements, userId).toEqual([]);
		}
	});
});

test.describe('the guide', () => {
	const g = E2E_GUIDE;
	const MY_GUIDE = `query ($c: ID!) { myGuide(conferenceId: $c) { sections { entries { pageId } } } }`;
	const READER_PAGE = `query ($c: ID!, $p: ID!) { guideReaderPage(conferenceId: $c, pageId: $p) { title } }`;
	const PAGE = `query ($id: ID!) { guidePage(id: $id) { id } }`;

	type Guide = { myGuide: { sections: { entries: { pageId: string }[] }[] } | null };
	const pagesIn = (guide: Guide['myGuide']) =>
		(guide?.sections ?? []).flatMap((section) => section.entries.map((entry) => entry.pageId));

	test('a reader gets their pages through the reader view, never the rows', async ({ browser }) => {
		const delegate = await signedIn(browser, [g.people.delegateA]);
		expect(
			await partOf({ page: delegate, conferenceId: g.conferenceA, userId: g.people.delegateA })
		).toEqual({
			participant: true,
			team: false
		});

		const guide = await gql<Guide>(delegate, MY_GUIDE, { c: g.conferenceA });
		expect(guide.errors, JSON.stringify(guide)).toBeUndefined();
		const readable = pagesIn(guide.data?.myGuide ?? null);
		expect(readable).toContain(g.pages.committee);

		for (const pageId of readable) {
			const viaService = await gql<{ guideReaderPage: { title: string } | null }>(
				delegate,
				READER_PAGE,
				{ c: g.conferenceA, p: pageId }
			);
			expect(viaService.data?.guideReaderPage, pageId).not.toBeNull();
			// the rows hold drafts and every scope: readers never read them
			const viaAbility = await gql<{ guidePage: { id: string } | null }>(delegate, PAGE, {
				id: pageId
			});
			expect(viaAbility.data?.guidePage ?? null, pageId).toBeNull();
		}

		// a page outside their sidebar: neither path
		for (const pageId of [g.pages.own, g.pages.hidden]) {
			expect(readable).not.toContain(pageId);
			const viaService = await gql<{ guideReaderPage: unknown }>(delegate, READER_PAGE, {
				c: g.conferenceA,
				p: pageId
			});
			expect(viaService.data?.guideReaderPage ?? null, pageId).toBeNull();
			const viaAbility = await gql<{ guidePage: unknown }>(delegate, PAGE, { id: pageId });
			expect(viaAbility.data?.guidePage ?? null, pageId).toBeNull();
		}
	});

	test('somebody without a part gets neither the reader view nor the rows', async ({ browser }) => {
		// the content lead of a conference without a series: A's pages reach nothing of theirs
		const lead = await signedIn(browser, [g.people.contentLeadC]);
		expect(
			await partOf({ page: lead, conferenceId: g.conferenceA, userId: g.people.contentLeadC })
		).toEqual({ participant: false, team: false });

		const guide = await gql<Guide>(lead, MY_GUIDE, { c: g.conferenceA });
		expect(pagesIn(guide.data?.myGuide ?? null)).toEqual([]);
		for (const pageId of [g.pages.committee, g.pages.everywhere]) {
			const viaService = await gql<{ guideReaderPage: unknown }>(lead, READER_PAGE, {
				c: g.conferenceA,
				p: pageId
			});
			expect(viaService.data?.guideReaderPage ?? null, pageId).toBeNull();
			const viaAbility = await gql<{ guidePage: unknown }>(lead, PAGE, { id: pageId });
			expect(viaAbility.data?.guidePage ?? null, pageId).toBeNull();
		}
	});
});

test.describe('the chat contacts', () => {
	// the reading conference: its spec only marks chats read, which changes no contact
	const fixture = messagesFixture('read');
	const { anna, bert, dora } = fixture.delegates;
	const { care, member } = fixture.team;
	const CONTACTS = `query ($c: ID!) { chatContacts(conferenceId: $c) { participantId userId } }`;
	const USER = `query ($u: ID!) { users(where: { id: { eq: $u } }) { id } }`;
	type Contacts = { chatContacts: { participantId: string; userId: string | null }[] };

	const usersRead = async (page: Page, userId: string) =>
		((await gql<{ users: { id: string }[] }>(page, USER, { u: userId })).data?.users ?? []).map(
			(user) => user.id
		);

	test('tell a participant roles and no accounts, and participant care the accounts it reads anyway', async ({
		browser
	}) => {
		const annaPage = await signedIn(browser, [anna.id, fixture.claims(anna.id)]);
		const listed = await gql<Contacts>(annaPage, CONTACTS, { c: fixture.conferenceId });
		expect(listed.errors, JSON.stringify(listed)).toBeUndefined();
		const contacts = listed.data?.chatContacts ?? [];
		expect(contacts.map((contact) => contact.participantId)).toContain(
			fixture.participantId(dora.id)
		);
		// no account through the service, and none through the abilities for somebody of another delegation
		expect(contacts.every((contact) => contact.userId === null)).toBe(true);
		expect(await usersRead(annaPage, dora.id)).toEqual([]);
		// a co-delegate's account the abilities give her; the contacts still keep it back
		expect(await usersRead(annaPage, bert.id)).toEqual([bert.id]);

		const carePage = await signedIn(browser, [care.id, fixture.claims(care.id)]);
		const cared = await gql<Contacts>(carePage, CONTACTS, { c: fixture.conferenceId });
		expect(cared.errors, JSON.stringify(cared)).toBeUndefined();
		const doraContact = cared.data?.chatContacts.find(
			(contact) => contact.participantId === fixture.participantId(dora.id)
		);
		expect(doraContact?.userId).toBe(dora.id);
		expect(await usersRead(carePage, dora.id)).toEqual([dora.id]);

		// a team member answering no inbox lists nobody, though on the team
		const memberPage = await signedIn(browser, [member.id, fixture.claims(member.id)]);
		expect(
			await partOf({ page: memberPage, conferenceId: fixture.conferenceId, userId: member.id })
		).toEqual({ participant: false, team: true });
		expect(codeOf(await gql(memberPage, CONTACTS, { c: fixture.conferenceId }))).toBe('FORBIDDEN');
	});
});

test.describe('the statistics', () => {
	const fixture = announcementsFixture('auth');
	const other = announcementsFixture('ui');
	const STATISTICS = `query ($c: ID!) {
		getConferenceStatistics(conferenceId: $c) { countdowns { daysUntilConference } }
	}`;

	test('are read by exactly the people the abilities put on the team', async ({ browser }) => {
		test.setTimeout(120_000);
		const { people } = fixture;
		const everybody = [
			people.anna,
			people.supervisor,
			people.waiting,
			people.outsider,
			people.care,
			people.reviewer,
			people.member
		];
		for (const person of everybody) {
			const page = await signedIn(browser, [person.id, fixture.claims(person.id)]);
			for (const conferenceId of [fixture.conferenceId, other.conferenceId]) {
				const { team } = await partOf({ page, conferenceId, userId: person.id });
				const statistics = await gql(page, STATISTICS, { c: conferenceId });
				if (team) {
					expect(statistics.errors, `${person.id} ${JSON.stringify(statistics)}`).toBeUndefined();
				} else {
					expect(codeOf(statistics), `${person.id} in ${conferenceId}`).toBe('FORBIDDEN');
				}
			}
		}
	});

	test('tell a visitor nothing', async ({ page }) => {
		const statistics = await gql(page, STATISTICS, { c: fixture.conferenceId });
		expect(statistics.errors?.length).toBeGreaterThan(0);
		expect(statistics.data?.getConferenceStatistics ?? null).toBeNull();
	});
});
