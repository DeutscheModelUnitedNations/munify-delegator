import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs, makeTestUser } from '../support/auth';
import {
	E2E_ACCOUNT_TARGET_USER_ID,
	E2E_MGMT_ADMIN_ID,
	E2E_PAPER_DELEGATE_USER_ID
} from '../seed/seed';

// Name and birthday decide about age limits, consents and certificates: whoever is registered for a
// conference no longer changes them, the care team does.

type GraphQLResult = {
	data?: Record<string, unknown> | null;
	errors?: { message: string }[];
};

async function gql(page: Page, query: string, variables: Record<string, unknown> = {}) {
	const res = await page.request.post('/api/graphql', {
		headers: { 'x-locale': 'en' },
		data: { query, variables }
	});
	return (await res.json()) as GraphQLResult;
}

const READ = `query ($id: ID!) { user(id: $id) { givenName familyName birthday } ownIdentityLocked }`;
const UPDATE = `mutation ($id: ID!, $given: PersonName, $birthday: Date, $pronouns: String) {
	updateUser(id: $id, givenName: $given, birthday: $birthday, pronouns: $pronouns) { pronouns }
}`;
const CORRECT = `mutation ($id: ID!, $given: PersonName) {
	updateUsersIdentityInfo(id: $id, givenName: $given) { givenName }
}`;

test('a registered person changes neither their name nor their birthday', async ({ page }) => {
	const id = E2E_PAPER_DELEGATE_USER_ID;
	await loginAs(page, fixedTestUser(id));
	const before = await gql(page, READ, { id });
	expect(before.data?.ownIdentityLocked, JSON.stringify(before)).toBe(true);
	const stored = before.data?.user as { givenName: string; birthday: string };

	for (const change of [{ given: 'Somebody' }, { birthday: '1990-01-01' }]) {
		const refused = await gql(page, UPDATE, { id, ...change });
		expect(refused.errors?.[0]?.message, JSON.stringify(refused)).toMatch(/only the team/);
	}

	// The profile form sends every field with each save: unchanged ones pass.
	const saved = await gql(page, UPDATE, {
		id,
		given: stored.givenName,
		birthday: stored.birthday,
		pronouns: null
	});
	expect(saved.errors, JSON.stringify(saved)).toBeUndefined();
	expect((await gql(page, READ, { id })).data?.user).toEqual(before.data?.user);

	await page.goto('/my-account');
	await expect(page.locator('input[name="given_name"]')).toBeDisabled();
	await expect(page.locator('input[name="birthday"]')).toBeDisabled();
	await expect(page.locator('input[name="phone"]')).toBeEnabled();
});

test('whoever is registered nowhere still changes them', async ({ page }) => {
	const user = makeTestUser('identity-free');
	await loginAs(page, user);
	const id = user.preferred_username;
	const changed = await gql(page, UPDATE, { id, given: 'Changed', birthday: '2000-02-03' });
	expect(changed.errors, JSON.stringify(changed)).toBeUndefined();
	expect((await gql(page, READ, { id })).data).toMatchObject({
		user: { givenName: 'Changed', birthday: '2000-02-03' },
		ownIdentityLocked: false
	});
});

test('participant care corrects them, a participant nobody else’s', async ({ page }) => {
	const id = E2E_ACCOUNT_TARGET_USER_ID;
	await loginAs(page, fixedTestUser(E2E_PAPER_DELEGATE_USER_ID));
	const refused = await gql(page, CORRECT, { id, given: 'Somebody' });
	expect(refused.errors?.length, JSON.stringify(refused)).toBeGreaterThan(0);

	await loginAs(page, fixedTestUser(E2E_MGMT_ADMIN_ID));
	const before = (await gql(page, READ, { id })).data?.user as { givenName: string };
	const corrected = await gql(page, CORRECT, { id, given: 'Corrected' });
	expect(corrected.data?.updateUsersIdentityInfo, JSON.stringify(corrected)).toEqual({
		givenName: 'Corrected'
	});
	await gql(page, CORRECT, { id, given: before.givenName });
});
