import type { Browser } from '@playwright/test';
import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { paperNotificationsFixture as fixture } from '../seed/paperNotifications';
import { graphql, type GraphQLResult } from '../support/graphql';

// Following agenda items and the webhooks they call (`src/api/handlers/agendaItemSubscription/`,
// `notificationWebhook/`): only who may review papers in the conference follows, any agenda item
// of it; a webhook is its owner's alone, its token never read back; addresses inside a private
// network are refused. Uses the paper notification fixture (e2e/seed/paperNotifications.ts),
// whose people no other spec gives webhooks.
test.describe.configure({ mode: 'serial', timeout: 90_000 });

const codeOf = (result: GraphQLResult) => result.errors?.[0]?.extensions?.code;

async function signedIn(browser: Browser, id: string) {
	const page = await (await browser.newContext()).newPage();
	await loginAs(page, fixedTestUser(id, fixture.claims(id)));
	return page;
}

const FOLLOWABLE = `query ($c: ID!) { myFollowableAgendaItems(conferenceId: $c) { id ownCommittee following } }`;
const FOLLOW = `mutation ($i: ID!) { followAgendaItem(agendaItemId: $i) }`;
const UPDATE = `mutation ($i: ID!, $w: ID) { updateAgendaItemSubscription(agendaItemId: $i, webhookId: $w) }`;
const CREATE_WEBHOOK = `mutation ($name: String!, $kind: NotificationwebhookkindEnum!, $url: String!, $token: String!) {
	createNotificationWebhook(name: $name, kind: $kind, url: $url, token: $token)
}`;
const WEBHOOKS = `{ myNotificationWebhooks { id name kind url } }`;
const DELETE_WEBHOOK = `mutation ($id: ID!) { deleteNotificationWebhook(id: $id) }`;

const ROUTINE_URL = 'https://api.anthropic.com/v1/claude_code/routines/trig_01E2EAUTHZ/fire';

let owner: Page;
let other: Page;
let webhookId: string;

test.beforeAll(async ({ browser }) => {
	owner = await signedIn(browser, fixture.team.srChair.id);
	other = await signedIn(browser, fixture.team.quiet.id);
	for (const page of [owner, other]) {
		const stored = await graphql<{ myNotificationWebhooks: { id: string }[] }>({
			page,
			query: WEBHOOKS,
			locale: 'en'
		});
		for (const webhook of stored.data?.myNotificationWebhooks ?? []) {
			await graphql({ page, query: DELETE_WEBHOOK, variables: { id: webhook.id }, locale: 'en' });
		}
	}
});

test('a role that may not review papers follows nothing', async ({ browser }) => {
	const member = await signedIn(browser, fixture.team.member.id);
	expect(
		codeOf(
			await graphql({
				page: member,
				query: FOLLOWABLE,
				variables: { c: fixture.conferenceId },
				locale: 'en'
			})
		)
	).toBe('FORBIDDEN');
	expect(
		codeOf(
			await graphql({
				page: member,
				query: FOLLOW,
				variables: { i: fixture.srAgendaItemId },
				locale: 'en'
			})
		)
	).toBe('FORBIDDEN');
});

test('a reviewer sees every agenda item of the conference, own committees marked', async () => {
	type Items = { myFollowableAgendaItems: { id: string; ownCommittee: boolean }[] };
	const result = await graphql<Items>({
		page: owner,
		query: FOLLOWABLE,
		variables: { c: fixture.conferenceId },
		locale: 'en'
	});
	expect(result.errors, JSON.stringify(result)).toBeUndefined();
	const items = result.data?.myFollowableAgendaItems ?? [];
	expect(items.map((item) => [item.id, item.ownCommittee]).sort()).toEqual(
		[
			[fixture.gvAgendaItemId, false],
			[fixture.srAgendaItemId, true]
		].sort()
	);
});

test('a webhook is saved without giving its token back, and refused inside a private network', async () => {
	const created = await graphql<{ createNotificationWebhook: string }>({
		page: owner,
		query: CREATE_WEBHOOK,
		variables: {
			name: 'Korrektur',
			kind: 'CLAUDE_ROUTINE',
			url: ROUTINE_URL,
			token: 'sk-ant-oat01-e2e-not-a-real-token'
		},
		locale: 'en'
	});
	expect(created.errors, JSON.stringify(created)).toBeUndefined();
	webhookId = created.data?.createNotificationWebhook ?? '';

	const tokenRead = await graphql({
		page: owner,
		query: `{ myNotificationWebhooks { id token } }`,
		locale: 'en'
	});
	expect(tokenRead.errors?.[0]?.message).toMatch(/token/);

	const taken = await graphql({
		page: owner,
		query: CREATE_WEBHOOK,
		variables: {
			name: 'Korrektur',
			kind: 'CLAUDE_ROUTINE',
			url: ROUTINE_URL,
			token: 'sk-ant-oat01-e2e-not-a-real-token'
		},
		locale: 'en'
	});
	expect(codeOf(taken)).toBe('CONFLICT');

	for (const url of [
		'https://127.0.0.1/hook',
		'https://localhost/hook',
		'http://hooks.example.org'
	]) {
		const refused = await graphql({
			page: owner,
			query: CREATE_WEBHOOK,
			variables: {
				name: `Intern ${url}`,
				kind: 'GENERIC',
				url,
				token: 'e2e-generic-token'
			},
			locale: 'en'
		});
		expect(codeOf(refused), url).toBe('INVALID_INPUT');
	}
});

test("nobody reads, changes, tests, deletes or picks somebody else's webhook", async () => {
	type Webhooks = { myNotificationWebhooks: { id: string }[] };
	const seen = await graphql<Webhooks>({ page: other, query: WEBHOOKS, locale: 'en' });
	expect(seen.data?.myNotificationWebhooks.map((webhook) => webhook.id)).not.toContain(webhookId);

	for (const [query, variables] of [
		[`mutation ($id: ID!) { updateNotificationWebhook(id: $id, name: "Meins") }`, {}],
		[`mutation ($id: ID!) { testNotificationWebhook(id: $id) { status } }`, {}],
		[DELETE_WEBHOOK, {}]
	] as const) {
		expect(
			codeOf(
				await graphql({
					page: other,
					query,
					variables: { id: webhookId, ...variables },
					locale: 'en'
				})
			),
			query
		).toBe('NOT_FOUND');
	}
	expect(
		codeOf(
			await graphql({
				page: other,
				query: UPDATE,
				variables: { i: fixture.gvAgendaItemId, w: webhookId },
				locale: 'en'
			})
		)
	).toBe('NOT_FOUND');

	// its owner picks it
	const picked = await graphql({
		page: owner,
		query: UPDATE,
		variables: { i: fixture.srAgendaItemId, w: webhookId },
		locale: 'en'
	});
	expect(picked.errors, JSON.stringify(picked)).toBeUndefined();
	const removed = await graphql({
		page: owner,
		query: UPDATE,
		variables: { i: fixture.srAgendaItemId, w: null },
		locale: 'en'
	});
	expect(removed.errors, JSON.stringify(removed)).toBeUndefined();
	expect(
		(
			await graphql({
				page: owner,
				query: DELETE_WEBHOOK,
				variables: { id: webhookId },
				locale: 'en'
			})
		).errors
	).toBeUndefined();
});
