import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import {
	E2E_DUPLICATE_EARLIER_NOTE,
	E2E_DUPLICATE_EARLIER_USER_ID,
	E2E_MGMT_ADMIN_ID,
	E2E_MGMT_TARGET_USER_ID,
	E2E_POSSIBLE_DUPLICATE_ID,
	E2E_TEAM_COORDINATOR_ID
} from '../seed/seed';
import { graphql } from '../support/graphql';

// A possible duplicate lets participant care read an account outside their conferences: its name
// and its care note, the reason the pair is shown - not its contact details, not for anybody else
// on the team. Once the pair is dismissed the note is withheld again, the name stays.

/** The earlier account as the caller may read it: `undefined` when not at all. */
async function earlierAccount(page: Page) {
	const result = await graphql({
		page,
		query: `query {
			users(where: { id: { eq: "${E2E_DUPLICATE_EARLIER_USER_ID}" } }) {
				id familyName globalNotes phone street
			}
		}`,
		locale: 'en'
	});
	expect(result.errors, JSON.stringify(result)).toBeUndefined();
	const users = result.data?.users;
	return Array.isArray(users) ? users[0] : undefined;
}

async function decide(page: Page, status: 'OPEN' | 'DISMISSED' | 'CONFIRMED') {
	const result = await graphql({
		page,
		query: `mutation ($id: ID!, $s: PossibleduplicatestatusEnum!) {
			decidePossibleDuplicate(id: $id, status: $s) { status }
		}`,
		variables: { id: E2E_POSSIBLE_DUPLICATE_ID, s: status },
		locale: 'en'
	});
	expect(result.errors, JSON.stringify(result)).toBeUndefined();
}

test('participant care reads the other account’s name and note, not its contact details', async ({
	page
}) => {
	await loginAs(page, fixedTestUser(E2E_MGMT_ADMIN_ID));

	const pairs = await graphql({
		page,
		query: `query { possibleDuplicates { id user { id globalNotes } candidate { id } } }`,
		locale: 'en'
	});
	expect(pairs.errors, JSON.stringify(pairs)).toBeUndefined();
	expect(JSON.stringify(pairs.data)).toContain(E2E_DUPLICATE_EARLIER_NOTE);

	const account = await earlierAccount(page);
	expect(account).toMatchObject({
		globalNotes: E2E_DUPLICATE_EARLIER_NOTE,
		phone: null,
		street: null
	});
});

test('a dismissed pair keeps the name, loses the note, and can be reopened', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_MGMT_ADMIN_ID));

	await decide(page, 'DISMISSED');
	try {
		expect(await earlierAccount(page)).toMatchObject({ globalNotes: null, phone: null });

		// still listed, so the dismissal can be undone
		const pairs = await graphql({
			page,
			query: `query { possibleDuplicates { id status candidate { id } user { id familyName } } }`,
			locale: 'en'
		});
		expect(pairs.errors, JSON.stringify(pairs)).toBeUndefined();
		expect(JSON.stringify(pairs.data)).toContain('DISMISSED');
	} finally {
		await decide(page, 'OPEN');
	}
	expect(await earlierAccount(page)).toMatchObject({ globalNotes: E2E_DUPLICATE_EARLIER_NOTE });
});

test('a confirmed pair carries the old account’s note over to the new one', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_MGMT_ADMIN_ID));

	const linkedNotes = async () => {
		const result = await graphql({
			page,
			query: `query {
				users(where: { id: { eq: "${E2E_MGMT_TARGET_USER_ID}" } }) {
					duplicatesAsCandidate(where: { status: CONFIRMED }) { user { globalNotes } }
				}
			}`,
			locale: 'en'
		});
		expect(result.errors, JSON.stringify(result)).toBeUndefined();
		return JSON.stringify(result.data);
	};

	// an open pair is a suspicion, not yet a fact: nothing is carried over
	expect(await linkedNotes()).not.toContain(E2E_DUPLICATE_EARLIER_NOTE);
	await decide(page, 'CONFIRMED');
	try {
		expect(await linkedNotes()).toContain(E2E_DUPLICATE_EARLIER_NOTE);
	} finally {
		await decide(page, 'OPEN');
	}
	expect(await linkedNotes()).not.toContain(E2E_DUPLICATE_EARLIER_NOTE);
});

test('the rest of the team sees neither the pairs nor the other account', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_TEAM_COORDINATOR_ID));

	const pairs = await graphql({ page, query: `query { possibleDuplicates { id } }`, locale: 'en' });
	expect(pairs.data?.possibleDuplicates, JSON.stringify(pairs)).toEqual([]);
	expect(await earlierAccount(page)).toBeUndefined();

	const decision = await graphql({
		page,
		query: `mutation ($id: ID!) { decidePossibleDuplicate(id: $id, status: DISMISSED) { id } }`,
		variables: { id: E2E_POSSIBLE_DUPLICATE_ID },
		locale: 'en'
	});
	expect(decision.errors?.[0]?.message, JSON.stringify(decision)).toMatch(/not found/);
});
