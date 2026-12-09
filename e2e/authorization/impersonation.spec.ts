import { test, expect, type Page } from '../support/test';
import pg from 'pg';
import { fixedTestUser, loginAs, makeTestUser, waitForHydration } from '../support/auth';
import {
	E2E_CONFERENCE_ID,
	E2E_MGMT_ADMIN_ID,
	E2E_MGMT_TARGET_USER_ID,
	E2E_PAYMENT_ADMIN_ID,
	E2E_PREP_CONFERENCE_ID,
	E2E_PREP_PARTICIPANT_USER_ID
} from '../seed/seed';
import { graphql } from '../support/graphql';

// Impersonation runs through the mock's copy of Logto's flow (a subject token from the Management
// API, exchanged with the impersonator's token as actor), so these pin down the whole chain: who
// may impersonate whom, that the session is the target's afterwards, that it never lends a role,
// and that the impersonation cannot be carried into somebody else's session.

type ImpersonationStatus = {
	isImpersonating: boolean;
	originalUser?: { sub: string } | null;
	impersonatedUser?: { sub: string; email: string } | null;
};

const status = (page: Page) =>
	graphql<{ impersonationStatus: ImpersonationStatus }>({
		page,
		query:
			'query { impersonationStatus { isImpersonating originalUser { sub } impersonatedUser { sub email } } }'
	}).then((json) => json.data?.impersonationStatus);

const start = (page: Page, targetUserId: string) =>
	graphql({ page, query: `mutation { startImpersonation(targetUserId: "${targetUserId}") }` });

/** Starts from `returnTo`, answering the conference to open as the target (or null). */
const startFrom = (page: Page, targetUserId: string, returnTo: string) =>
	graphql<{ startImpersonation: string | null }>({
		page,
		query:
			'mutation ($targetUserId: ID!, $returnTo: String) { startImpersonation(targetUserId: $targetUserId, returnTo: $returnTo) }',
		variables: { targetUserId, returnTo }
	});

const stopAndReturn = (page: Page) =>
	graphql<{ stopImpersonation: string | null }>({
		page,
		query: 'mutation { stopImpersonation }'
	}).then((json) => json.data?.stopImpersonation);

const canImpersonate = (page: Page, targetUserId: string) =>
	graphql<{ canImpersonateUser: boolean }>({
		page,
		query: `query { canImpersonateUser(targetUserId: "${targetUserId}") }`
	}).then((json) => json.data?.canImpersonateUser);

test('participant care acts as a participant of their conference, and stops again', async ({
	page
}) => {
	await loginAs(page, fixedTestUser(E2E_MGMT_ADMIN_ID));
	expect(await canImpersonate(page, E2E_MGMT_TARGET_USER_ID)).toBe(true);

	expect((await start(page, E2E_MGMT_TARGET_USER_ID)).errors).toBeUndefined();
	expect(await status(page)).toEqual({
		isImpersonating: true,
		originalUser: { sub: E2E_MGMT_ADMIN_ID },
		impersonatedUser: { sub: E2E_MGMT_TARGET_USER_ID, email: `${E2E_MGMT_TARGET_USER_ID}@e2e.test` }
	});

	// The whole app sees the target now, the header too
	await page.goto('/dashboard');
	await waitForHydration(page);
	// The header asks for the status once it is mounted
	const stop = page.getByRole('button', { name: /^(stellvertretung beenden|stop)$/i });
	await expect(stop).toBeVisible({ timeout: 15_000 });

	// No second impersonation on top
	const nested = await start(page, E2E_PAYMENT_ADMIN_ID);
	expect(nested.errors?.[0]?.extensions?.code).toBe('FORBIDDEN');

	await stop.click();
	await expect.poll(() => status(page)).toMatchObject({ isImpersonating: false });
});

test('participant care may not act as teammates, outsiders or themselves', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_MGMT_ADMIN_ID));

	for (const target of [E2E_PAYMENT_ADMIN_ID, E2E_PREP_PARTICIPANT_USER_ID, E2E_MGMT_ADMIN_ID]) {
		expect(await canImpersonate(page, target), target).toBe(false);
		const json = await start(page, target);
		expect(json.errors?.[0]?.extensions?.code, target).toBe('FORBIDDEN');
	}
	expect((await status(page))?.isImpersonating).toBe(false);
});

test('participant care may not act as a participant who also has a part elsewhere', async ({
	page
}) => {
	// The impersonation acts as the target in every conference, so one the actor does not look
	// after - here a place on its waiting list - rules the target out.
	const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
	await db.connect();
	const entryId = `e2e-impersonation-elsewhere-${Math.random().toString(36).slice(2)}`;
	try {
		await db.query(
			`INSERT INTO waiting_list_entry (id, conference_id, user_id, experience, motivation)
			VALUES ($1, $2, $3, '', '')`,
			[entryId, E2E_PREP_CONFERENCE_ID, E2E_MGMT_TARGET_USER_ID]
		);
		await loginAs(page, fixedTestUser(E2E_MGMT_ADMIN_ID));
		expect(await canImpersonate(page, E2E_MGMT_TARGET_USER_ID)).toBe(false);
		expect((await start(page, E2E_MGMT_TARGET_USER_ID)).errors?.[0]?.extensions?.code).toBe(
			'FORBIDDEN'
		);
	} finally {
		await db.query('DELETE FROM waiting_list_entry WHERE id = $1', [entryId]);
		await db.end();
	}
});

test('a plain participant may not act as anybody', async ({ page }) => {
	await loginAs(page, makeTestUser('impersonation-outsider'));
	expect(await canImpersonate(page, E2E_MGMT_TARGET_USER_ID)).toBe(false);
	expect((await start(page, E2E_MGMT_TARGET_USER_ID)).errors?.[0]?.extensions?.code).toBe(
		'FORBIDDEN'
	);
});

test('acting as somebody never lends the system admin role', async ({ page }) => {
	await loginAs(page, makeTestUser('impersonation-admin', { roles: ['admin'] }));
	const roles = () =>
		graphql<{ myOIDCRoles: string[] }>({ page, query: 'query { myOIDCRoles }' }).then(
			(json) => json.data?.myOIDCRoles
		);
	expect(await roles()).toEqual(['admin']);

	expect((await start(page, E2E_MGMT_TARGET_USER_ID)).errors).toBeUndefined();
	expect((await status(page))?.impersonatedUser?.sub).toBe(E2E_MGMT_TARGET_USER_ID);
	expect(await roles()).toEqual([]);

	await graphql({ page, query: 'mutation { stopImpersonation }' });
	expect(await roles()).toEqual(['admin']);
});

test('an impersonation cannot be carried into another session', async ({ page, browser }) => {
	await loginAs(page, fixedTestUser(E2E_MGMT_ADMIN_ID));
	expect((await start(page, E2E_MGMT_TARGET_USER_ID)).errors).toBeUndefined();
	const impersonationCookies = (await page.context().cookies()).filter((cookie) =>
		cookie.name.includes('impersonation')
	);
	// the session's own, not just the page it was started from (`impersonation_return`)
	expect(impersonationCookies.some((cookie) => cookie.name !== 'impersonation_return')).toBe(true);

	// Someone else's browser, with the impersonation cookies copied over
	const other = await browser.newContext();
	const otherPage = await other.newPage();
	try {
		const outsider = makeTestUser('impersonation-thief');
		await loginAs(otherPage, outsider);
		await other.addCookies(impersonationCookies);

		const stolen = await status(otherPage);
		expect(stolen?.isImpersonating).toBe(false);
		// ... and dropped rather than kept around
		const left = (await other.cookies()).filter((cookie) => cookie.name.includes('impersonation'));
		expect(left).toEqual([]);

		// Without any session of its own the cookie is no session either
		await other.clearCookies();
		await other.addCookies(impersonationCookies);
		const anonymous = await graphql<{ impersonationStatus: ImpersonationStatus }>({
			page: otherPage,
			query: 'query { impersonationStatus { isImpersonating } }'
		});
		expect(anonymous.data?.impersonationStatus.isImpersonating).toBe(false);
	} finally {
		await other.close();
	}

	await graphql({ page, query: 'mutation { stopImpersonation }' });
});

test('stopping returns to the page the impersonation was started from', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_MGMT_ADMIN_ID));
	const startedOn = `/dashboard/${E2E_CONFERENCE_ID}/team/participants?search=e2e#list`;

	// Started inside a conference the target takes part in: their overview of it opens
	const started = await startFrom(page, E2E_MGMT_TARGET_USER_ID, startedOn);
	expect(started.errors).toBeUndefined();
	expect(started.data?.startImpersonation).toBe(E2E_CONFERENCE_ID);

	await page.goto(`/dashboard/${E2E_CONFERENCE_ID}`);
	await waitForHydration(page);
	const stop = page.getByRole('button', { name: /^(stellvertretung beenden|stop)$/i });
	await expect(stop).toBeVisible({ timeout: 15_000 });
	await stop.click();

	await expect(page).toHaveURL((url) => url.pathname + url.search + url.hash === startedOn);
	expect((await status(page))?.isImpersonating).toBe(false);
	// Answered once: a second stop has nothing to return to
	expect(await stopAndReturn(page)).toBeNull();
});

test('starting outside the conferences the target takes part in opens their dashboard', async ({
	page
}) => {
	await loginAs(page, fixedTestUser(E2E_MGMT_ADMIN_ID));
	for (const startedOn of [
		`/dashboard/${E2E_PREP_CONFERENCE_ID}/team/participants`,
		'/dashboard'
	]) {
		const started = await startFrom(page, E2E_MGMT_TARGET_USER_ID, startedOn);
		expect(started.errors, startedOn).toBeUndefined();
		expect(started.data?.startImpersonation, startedOn).toBeNull();
		expect(await stopAndReturn(page), startedOn).toBe(startedOn);
	}
});

test('a page on another site is never returned to', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_MGMT_ADMIN_ID));
	const started = await startFrom(page, E2E_MGMT_TARGET_USER_ID, '//evil.example/dashboard');
	expect(started.data?.startImpersonation).toBeNull();
	expect(await stopAndReturn(page)).toBeNull();
});

test('an impersonation that ended otherwise forgets where it was started', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_MGMT_ADMIN_ID));
	await startFrom(page, E2E_MGMT_TARGET_USER_ID, `/dashboard/${E2E_CONFERENCE_ID}/team`);
	const cookies = await page.context().cookies();
	expect(cookies.some((cookie) => cookie.name === 'impersonation_return')).toBe(true);

	// The session's impersonation goes (as when it expires); the remembered page goes with it
	for (const cookie of cookies.filter(
		(c) => c.name.includes('impersonation') && c.name !== 'impersonation_return'
	)) {
		await page.context().clearCookies({ name: cookie.name });
	}
	expect((await status(page))?.isImpersonating).toBe(false);
	const left = await page.context().cookies();
	expect(left.some((cookie) => cookie.name === 'impersonation_return')).toBe(false);
	expect(await stopAndReturn(page)).toBeNull();
});
