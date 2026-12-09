import type { Browser, Page } from '@playwright/test';
import { test, expect } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { graphql, type GraphQLResult } from '../support/graphql';
import { KIOSK } from '../seed/kiosk';

// Kiosk mode (docs/architecture/documents.md, "Kiosk mode"): only participant care starts it; a
// claim link opens it once and never on a signed-in device without a PIN; the device acts as the
// person for their documents and for nothing else, until the team or time ends it.

const codeOf = (result: GraphQLResult) => result.errors?.[0]?.extensions?.code;

const START = `mutation ($c: ID!, $u: ID!, $pin: String) {
	startKioskSession(conferenceId: $c, userId: $u, pin: $pin) { sessionId claimUrl }
}`;
const END = `mutation ($id: ID!) { endKioskSession(id: $id) { id endedReason } }`;
const DEVICE = `query { kioskDevice { state userId hasPin } }`;

async function signedIn({ browser, id }: { browser: Browser; id: string }) {
	const page = await (await browser.newContext()).newPage();
	await loginAs(page, fixedTestUser(id));
	return page;
}

async function start({ care, pin }: { care: Page; pin?: string }) {
	const result = await graphql<{ startKioskSession: { sessionId: string; claimUrl: string } }>({
		page: care,
		query: START,
		variables: { c: KIOSK.conferenceId, u: KIOSK.kaiId, pin },
		locale: 'en'
	});
	expect(result.errors).toBeUndefined();
	const started = result.data?.startKioskSession;
	if (!started) throw new Error('no kiosk session started');
	return started;
}

/** A device nobody is signed in on that opens the claim link. */
async function claimedDevice({ browser, claimUrl }: { browser: Browser; claimUrl: string }) {
	const device = await (await browser.newContext()).newPage();
	await device.goto(claimUrl);
	return device;
}

test.describe.configure({ mode: 'serial' });

test('only participant care hands over a device', async ({ browser }) => {
	const reviewer = await signedIn({ browser, id: KIOSK.reviewerId });
	const refused = await graphql({
		page: reviewer,
		query: START,
		variables: { c: KIOSK.conferenceId, u: KIOSK.kaiId },
		locale: 'en'
	});
	expect(refused.data?.startKioskSession ?? null).toBeNull();
	expect(codeOf(refused)).toBeDefined();

	const participant = await signedIn({ browser, id: KIOSK.kimId });
	const own = await graphql({
		page: participant,
		query: START,
		variables: { c: KIOSK.conferenceId, u: KIOSK.kimId },
		locale: 'en'
	});
	expect(own.data?.startKioskSession ?? null).toBeNull();
});

test('a claim link opens kiosk mode once, as the person, for their documents only', async ({
	browser
}) => {
	const care = await signedIn({ browser, id: KIOSK.careId });
	const { claimUrl } = await start({ care });

	const device = await claimedDevice({ browser, claimUrl });
	await device.waitForURL(/\/kiosk$/);
	const seen = await graphql<{ kioskDevice: { state: string; userId: string } }>({
		page: device,
		query: DEVICE
	});
	expect(seen.data?.kioskDevice).toMatchObject({ state: 'OPEN', userId: KIOSK.kaiId });

	// the person's documents, nothing else of the API or the app
	const documents = await graphql({
		page: device,
		query: `query ($c: ID!) { myDocumentSituation(conferenceId: $c) { __typename } }`,
		variables: { c: KIOSK.conferenceId }
	});
	expect(documents.errors).toBeUndefined();
	const other = await graphql({ page: device, query: `query { conferences { id } }` });
	expect(codeOf(other)).toBe('FORBIDDEN');
	await device.goto(`/dashboard/${KIOSK.conferenceId}`);
	await device.waitForURL(/\/kiosk$/);

	// the link is spent
	const second = await claimedDevice({ browser, claimUrl });
	await second.waitForURL(/\/kiosk\?claim=INVALID$/);
	await expect(second.getByTestId('kiosk-refused')).toBeVisible();
});

test('a signed-in device opens only a session with a PIN', async ({ browser }) => {
	const care = await signedIn({ browser, id: KIOSK.careId });
	const { claimUrl } = await start({ care });
	await care.goto(claimUrl);
	await care.waitForURL(/\/kiosk\?claim=NEEDS_PIN$/);
	// still the team's own account
	const after = await graphql({ page: care, query: `query { conferences { id } }` });
	expect(after.errors).toBeUndefined();
});

test('the team ends a session, and the device is nobody then', async ({ browser }) => {
	const care = await signedIn({ browser, id: KIOSK.careId });
	const { sessionId, claimUrl } = await start({ care, pin: '1357' });
	const device = await claimedDevice({ browser, claimUrl });
	await device.waitForURL(/\/kiosk$/);

	const ended = await graphql<{ endKioskSession: { endedReason: string } }>({
		page: care,
		query: END,
		variables: { id: sessionId }
	});
	expect(ended.data?.endKioskSession.endedReason).toBe('STAFF');

	const seen = await graphql<{ kioskDevice: { state: string; userId: string | null } }>({
		page: device,
		query: DEVICE
	});
	expect(seen.data?.kioskDevice.state).toBe('ENDED');
	const documents = await graphql({
		page: device,
		query: `query ($c: ID!) { myDocumentSituation(conferenceId: $c) { __typename } }`,
		variables: { c: KIOSK.conferenceId }
	});
	expect(documents.data?.myDocumentSituation ?? null).toBeNull();
});
