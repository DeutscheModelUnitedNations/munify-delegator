import { test, expect } from '../support/test';
import { fixedTestUser, loginAs, makeTestUser } from '../support/auth';
import { E2E_SCHOOL_CARE_ID, E2E_SHARED_SCHOOL_ID, E2E_TYPO_SCHOOL_ID } from '../seed/schools';
import { graphql } from '../support/graphql';

// Schools are shared by every conference, so participant care deletes one (`deleteSchool`, for a
// name typed wrongly) only while nobody outside its conferences names it.

const DELETE = `mutation ($id: ID!) { deleteSchool(id: $id) }`;
const READ = `query ($id: ID!) { schools(where: { id: { eq: $id } }) { id } }`;

test('participant care deletes a school only its own conferences name', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_SCHOOL_CARE_ID));

	const shared = await graphql({
		page,
		query: DELETE,
		variables: { id: E2E_SHARED_SCHOOL_ID },
		locale: 'en'
	});
	expect(shared.errors?.[0]?.message, JSON.stringify(shared)).toMatch(/other conferences/i);
	expect(
		(await graphql({ page, query: READ, variables: { id: E2E_SHARED_SCHOOL_ID }, locale: 'en' }))
			.data?.schools
	).toHaveLength(1);

	const typo = await graphql({
		page,
		query: DELETE,
		variables: { id: E2E_TYPO_SCHOOL_ID },
		locale: 'en'
	});
	expect(typo.errors, JSON.stringify(typo)).toBeUndefined();
	expect(
		(await graphql({ page, query: READ, variables: { id: E2E_TYPO_SCHOOL_ID }, locale: 'en' })).data
			?.schools
	).toEqual([]);
});

test('nobody outside the care team deletes a school', async ({ page }) => {
	await loginAs(page, makeTestUser('authz-school-deleter'));
	const result = await graphql({
		page,
		query: DELETE,
		variables: { id: E2E_SHARED_SCHOOL_ID },
		locale: 'en'
	});
	expect(result.errors?.[0]?.message, JSON.stringify(result)).toMatch(/not found/i);
});
