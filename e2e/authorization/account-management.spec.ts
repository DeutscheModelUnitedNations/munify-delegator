import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs, makeTestUser } from '../support/auth';
import {
	E2E_ACCOUNT_ADMIN_USER_ID,
	E2E_ACCOUNT_TARGET_USER_ID,
	E2E_CONFERENCE_ID,
	E2E_MGMT_ADMIN_ID,
	E2E_MGMT_TARGET_USER_ID,
	E2E_PAYMENT_ADMIN_ID,
	E2E_PREP_PARTICIPANT_USER_ID
} from '../seed/seed';

// Managing somebody's login at the identity provider: participant care, for the people it may
// impersonate, in person only (never while impersonating). These pin down who is refused, before
// anything reaches the provider; the provider side is unit tested (providerAccount.test.ts).

type GraphQLResult = {
	data?: Record<string, unknown> | null;
	errors?: { extensions?: { code?: string } }[];
};

async function graphql(page: Page, query: string): Promise<GraphQLResult> {
	const res = await page.request.post('/api/graphql', { data: { query } });
	return res.json();
}

const codeOf = (result: GraphQLResult) => result.errors?.[0]?.extensions?.code;

const canManage = (page: Page, userId: string) =>
	graphql(
		page,
		`query { canManageAccount(conferenceId: "${E2E_CONFERENCE_ID}", userId: "${userId}") }`
	).then((json) => json.data?.canManageAccount);

const signOut = (page: Page, userId: string, reason = 'Asked for it on the phone') =>
	graphql(
		page,
		`mutation { signOutAccountEverywhere(conferenceId: "${E2E_CONFERENCE_ID}", userId: "${userId}", reason: ${JSON.stringify(reason)}) { mailSent } }`
	);

test('participant care may manage the login of a participant of their conference', async ({
	page
}) => {
	await loginAs(page, fixedTestUser(E2E_MGMT_ADMIN_ID));
	expect(await canManage(page, E2E_ACCOUNT_TARGET_USER_ID)).toBe(true);
});

test('a change without a reason is refused', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_MGMT_ADMIN_ID));
	expect(codeOf(await signOut(page, E2E_MGMT_TARGET_USER_ID, '  '))).toBe('INVALID_INPUT');
});

test('participant care may not manage teammates, outsiders or themselves', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_MGMT_ADMIN_ID));
	for (const target of [E2E_PAYMENT_ADMIN_ID, E2E_PREP_PARTICIPANT_USER_ID, E2E_MGMT_ADMIN_ID]) {
		expect(await canManage(page, target), target).toBe(false);
		expect(codeOf(await signOut(page, target)), target).toBe('NOT_FOUND');
	}
});

test('nobody manages the login of a system admin taking part, a system admin neither', async ({
	page
}) => {
	// signing in stores the roles the provider grants (`user.systemRoles`)
	await loginAs(page, fixedTestUser(E2E_ACCOUNT_ADMIN_USER_ID, { roles: ['admin'] }));

	await loginAs(page, fixedTestUser(E2E_MGMT_ADMIN_ID));
	expect(await canManage(page, E2E_ACCOUNT_ADMIN_USER_ID)).toBe(false);
	expect(codeOf(await signOut(page, E2E_ACCOUNT_ADMIN_USER_ID))).toBe('NOT_FOUND');
	const impersonation = await graphql(
		page,
		`mutation { startImpersonation(targetUserId: "${E2E_ACCOUNT_ADMIN_USER_ID}") }`
	);
	expect(codeOf(impersonation)).toBe('FORBIDDEN');

	await loginAs(page, makeTestUser('account-management-other-admin', { roles: ['admin'] }));
	expect(await canManage(page, E2E_ACCOUNT_ADMIN_USER_ID)).toBe(false);
	expect(codeOf(await signOut(page, E2E_ACCOUNT_ADMIN_USER_ID))).toBe('NOT_FOUND');
});

test('a participant may not manage anybody, nor read the log', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_MGMT_TARGET_USER_ID));
	expect(await canManage(page, E2E_MGMT_ADMIN_ID)).toBe(false);
	expect(codeOf(await signOut(page, E2E_MGMT_ADMIN_ID))).toBe('FORBIDDEN');

	const log = await graphql(
		page,
		`query { accountActions(where: { userId: { eq: "${E2E_MGMT_TARGET_USER_ID}" } }) { reason } }`
	);
	expect(log.data?.accountActions).toEqual([]);
});

test('an outsider may not manage anybody', async ({ page }) => {
	await loginAs(page, makeTestUser('account-management-outsider'));
	expect(await canManage(page, E2E_MGMT_TARGET_USER_ID)).toBe(false);
	expect(codeOf(await signOut(page, E2E_MGMT_TARGET_USER_ID))).toBe('FORBIDDEN');
});

test('nobody manages logins while acting as somebody else', async ({ page }) => {
	await loginAs(page, makeTestUser('account-management-admin', { roles: ['admin'] }));
	expect(await canManage(page, E2E_MGMT_TARGET_USER_ID)).toBe(true);

	const started = await graphql(
		page,
		`mutation { startImpersonation(targetUserId: "${E2E_MGMT_ADMIN_ID}") }`
	);
	expect(started.errors).toBeUndefined();
	try {
		// now participant care in the conference, and still refused
		expect(await canManage(page, E2E_MGMT_TARGET_USER_ID)).toBe(false);
		expect(codeOf(await signOut(page, E2E_MGMT_TARGET_USER_ID))).toBe('FORBIDDEN');
	} finally {
		await graphql(page, 'mutation { stopImpersonation }');
	}
});

test("the reset link opens the provider's forgot-password screen, the address filled in", async ({
	page
}) => {
	const res = await page.request.get('/auth/reset-password?email=ada%40example.org', {
		maxRedirects: 0
	});
	expect(res.status()).toBe(302);
	// the provider may sit under the app's own origin (oidc-mock at /oidc), named by path only
	const location = new URL(res.headers()['location'] ?? '', res.url());
	expect(location.searchParams.get('first_screen')).toBe('reset_password');
	expect(location.searchParams.get('login_hint')).toBe('ada@example.org');
	expect(location.searchParams.get('code_challenge_method')).toBe('S256');

	// an address that is none is left out rather than passed on
	const odd = await page.request.get('/auth/reset-password?email=%3Cscript%3E', {
		maxRedirects: 0
	});
	expect(new URL(odd.headers()['location'] ?? '', odd.url()).searchParams.has('login_hint')).toBe(
		false
	);
});
