import type { Browser } from '@playwright/test';
import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { paperNotificationsFixture as fixture } from '../seed/paperNotifications';

// Following agenda items and the webhooks they call (`src/api/handlers/agendaItemSubscription/`,
// `notificationWebhook/`): only who may review papers in the conference follows, any agenda item
// of it; a webhook is its owner's alone, its token never read back; addresses inside a private
// network are refused. Uses the paper notification fixture (e2e/seed/paperNotifications.ts),
// whose people no other spec gives webhooks.
test.describe.configure({ mode: 'serial', timeout: 90_000 });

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
		const stored = await gql<{ myNotificationWebhooks: { id: string }[] }>(page, WEBHOOKS);
		for (const webhook of stored.data?.myNotificationWebhooks ?? []) {
			await gql(page, DELETE_WEBHOOK, { id: webhook.id });
		}
	}
});

test('a role that may not review papers follows nothing', async ({ browser }) => {
	const member = await signedIn(browser, fixture.team.member.id);
	expect(codeOf(await gql(member, FOLLOWABLE, { c: fixture.conferenceId }))).toBe('FORBIDDEN');
	expect(codeOf(await gql(member, FOLLOW, { i: fixture.srAgendaItemId }))).toBe('FORBIDDEN');
});

test('a reviewer sees every agenda item of the conference, own committees marked', async () => {
	type Items = { myFollowableAgendaItems: { id: string; ownCommittee: boolean }[] };
	const result = await gql<Items>(owner, FOLLOWABLE, { c: fixture.conferenceId });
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
	const created = await gql<{ createNotificationWebhook: string }>(owner, CREATE_WEBHOOK, {
		name: 'Korrektur',
		kind: 'CLAUDE_ROUTINE',
		url: ROUTINE_URL,
		token: 'sk-ant-oat01-e2e-not-a-real-token'
	});
	expect(created.errors, JSON.stringify(created)).toBeUndefined();
	webhookId = created.data?.createNotificationWebhook ?? '';

	const tokenRead = await gql(owner, `{ myNotificationWebhooks { id token } }`);
	expect(tokenRead.errors?.[0]?.message).toMatch(/token/);

	const taken = await gql(owner, CREATE_WEBHOOK, {
		name: 'Korrektur',
		kind: 'CLAUDE_ROUTINE',
		url: ROUTINE_URL,
		token: 'sk-ant-oat01-e2e-not-a-real-token'
	});
	expect(codeOf(taken)).toBe('CONFLICT');

	for (const url of [
		'https://127.0.0.1/hook',
		'https://localhost/hook',
		'http://hooks.example.org'
	]) {
		const refused = await gql(owner, CREATE_WEBHOOK, {
			name: `Intern ${url}`,
			kind: 'GENERIC',
			url,
			token: 'e2e-generic-token'
		});
		expect(codeOf(refused), url).toBe('INVALID_INPUT');
	}
});

test("nobody reads, changes, tests, deletes or picks somebody else's webhook", async () => {
	type Webhooks = { myNotificationWebhooks: { id: string }[] };
	const seen = await gql<Webhooks>(other, WEBHOOKS);
	expect(seen.data?.myNotificationWebhooks.map((webhook) => webhook.id)).not.toContain(webhookId);

	for (const [query, variables] of [
		[`mutation ($id: ID!) { updateNotificationWebhook(id: $id, name: "Meins") }`, {}],
		[`mutation ($id: ID!) { testNotificationWebhook(id: $id) { status } }`, {}],
		[DELETE_WEBHOOK, {}]
	] as const) {
		expect(codeOf(await gql(other, query, { id: webhookId, ...variables })), query).toBe(
			'NOT_FOUND'
		);
	}
	expect(codeOf(await gql(other, UPDATE, { i: fixture.gvAgendaItemId, w: webhookId }))).toBe(
		'NOT_FOUND'
	);

	// its owner picks it
	const picked = await gql(owner, UPDATE, { i: fixture.srAgendaItemId, w: webhookId });
	expect(picked.errors, JSON.stringify(picked)).toBeUndefined();
	const removed = await gql(owner, UPDATE, { i: fixture.srAgendaItemId, w: null });
	expect(removed.errors, JSON.stringify(removed)).toBeUndefined();
	expect((await gql(owner, DELETE_WEBHOOK, { id: webhookId })).errors).toBeUndefined();
});
