import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs, waitForHydration } from '../support/auth';
import {
	E2E_ASSIGNMENT_ADMIN_ID,
	E2E_ASSIGNMENT_DELEGATION_ID,
	E2E_ASSIGNMENT_NATION_ALPHA3,
	E2E_CONFERENCE_ID,
	E2E_SPLIT_DELEGATION_ID,
	E2E_SPLIT_MEMBER_1_ID,
	E2E_SPLIT_MEMBER_2_ID
} from '../seed/seed';
import { nationRoleId } from '../support/roles';

// The draft is planned through the API: the board's drag and drop (@thisux/sveltednd) is flaky to
// drive from Playwright and not what is under test here. Applying goes through the finish tab,
// which is. Both tests apply the whole draft of the same conference, so they run one after the
// other.
test.describe.configure({ mode: 'serial' });

type GraphQLResult = { data?: Record<string, unknown> | null; errors?: { message: string }[] };

async function gql(page: Page, query: string, variables: Record<string, unknown> = {}) {
	const res = await page.request.post('/api/graphql', { data: { query, variables } });
	return (await res.json()) as GraphQLResult;
}

async function applyFromFinishTab(page: Page) {
	await page.goto(`/dashboard/${E2E_CONFERENCE_ID}/team/assignment/finish`);
	await waitForHydration(page);
	const apply = page.getByRole('button', { name: /zuteilung übernehmen|apply assignment/i });
	await expect(apply.first()).toBeEnabled({ timeout: 15_000 });
	await apply.first().click();
	const modal = page.locator('.modal-open, dialog[open]');
	await modal.getByRole('button', { name: /zuteilung übernehmen|apply assignment/i }).click();
	await expect(page.getByText(/keine geplanten änderungen|no planned changes/i)).toBeVisible({
		timeout: 15_000
	});
}

test('the board search narrows the pool and fades sizes without matches', async ({ page }) => {
	// Runs before the delegation gets a role below: it is still in the pool of one.
	await loginAs(page, fixedTestUser(E2E_ASSIGNMENT_ADMIN_ID), {
		startUrl: `/dashboard/${E2E_CONFERENCE_ID}/team/assignment/delegations?size=1`
	});
	await waitForHydration(page);

	const search = page.getByRole('searchbox', {
		name: /zuteilung durchsuchen|search the assignment/i
	});
	// the codename search finds an application by its id too
	await search.fill(E2E_ASSIGNMENT_DELEGATION_ID);

	const pool = page.getByRole('region', { name: /ohne rolle|without a role/i });
	await expect(pool.locator('.badge').first()).toHaveText('1', { timeout: 15_000 });
	// the split fixture's delegation of two is no match, so its size steps back
	const sizes = page.getByRole('group', { name: /gruppengröße|group size/i });
	await expect(sizes.getByRole('tab', { name: '2', exact: true })).toHaveAttribute(
		'title',
		/keine treffer|nothing the search finds/i
	);
	await expect(sizes.getByRole('tab', { name: '1', exact: true })).not.toHaveAttribute(
		'title',
		/keine treffer|nothing the search finds/i
	);

	// the search stays on the single participants tab, and the cross clears it
	await page.locator('a[href$="/team/assignment/singles"]').first().click();
	await page.waitForURL(/\/team\/assignment\/singles/);
	await expect(search).toHaveValue(E2E_ASSIGNMENT_DELEGATION_ID);
	await page
		.getByRole('button', { name: /suche leeren|clear search/i })
		.first()
		.click();
	await expect(search).toHaveValue('');
});

test('an admin plans a nation for a delegation and applies it', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_ASSIGNMENT_ADMIN_ID), {
		startUrl: `/dashboard/${E2E_CONFERENCE_ID}/team/assignment/sighting`
	});

	const planned = await gql(
		page,
		`mutation ($d: ID!, $r: ID) { assignDelegation(delegationId: $d, roleId: $r) }`,
		{
			d: E2E_ASSIGNMENT_DELEGATION_ID,
			r: await nationRoleId(page, E2E_CONFERENCE_ID, E2E_ASSIGNMENT_NATION_ALPHA3)
		}
	);
	expect(planned.data?.assignDelegation, JSON.stringify(planned)).toBe(true);

	// Planned is not applied: the registration is untouched until the finish tab writes it.
	const before = await gql(page, `query ($d: ID!) { delegation(id: $d) { assignedRoleId } }`, {
		d: E2E_ASSIGNMENT_DELEGATION_ID
	});
	expect(before.data?.delegation).toEqual({ assignedRoleId: null });

	await applyFromFinishTab(page);

	await expect
		.poll(
			async () => {
				const json = await gql(
					page,
					`query ($d: ID!) { delegation(id: $d) { assignedRole { nationAlpha3Code } } }`,
					{ d: E2E_ASSIGNMENT_DELEGATION_ID }
				);
				const delegation = json.data?.delegation as
					{ assignedRole: { nationAlpha3Code: string | null } | null } | undefined;
				return delegation?.assignedRole?.nationAlpha3Code;
			},
			{ timeout: 15_000 }
		)
		.toBe(E2E_ASSIGNMENT_NATION_ALPHA3);
});

test('an admin splits a delegation into two single-member delegations', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_ASSIGNMENT_ADMIN_ID), {
		startUrl: `/dashboard/${E2E_CONFERENCE_ID}/team/assignment/delegations`
	});

	const memberIds = await gql(page, `query ($d: ID!) { delegation(id: $d) { members { id } } }`, {
		d: E2E_SPLIT_DELEGATION_ID
	});
	const members = (memberIds.data?.delegation as { members: { id: string }[] }).members;
	expect(members).toHaveLength(2);

	const split = await gql(
		page,
		`mutation ($d: ID!, $p: [AssignmentSplitPartInput!]!) { splitDelegation(delegationId: $d, parts: $p) }`,
		{ d: E2E_SPLIT_DELEGATION_ID, p: members.map((member) => ({ memberIds: [member.id] })) }
	);
	expect(split.data?.splitDelegation, JSON.stringify(split)).toBe(true);

	await applyFromFinishTab(page);

	await expect
		.poll(
			async () => {
				const userIds = JSON.stringify([E2E_SPLIT_MEMBER_1_ID, E2E_SPLIT_MEMBER_2_ID]);
				const json = await gql(
					page,
					`query {
						delegationMembers(where: { conference: { id: { eq: "${E2E_CONFERENCE_ID}" } }, user: { id: { in: ${userIds} } } }) {
							delegation { id members(limit: 50) { id } }
						}
					}`
				);
				const rows = (json.data?.delegationMembers ?? []) as {
					delegation: { id: string; members: { id: string }[] };
				}[];
				const delegationIds = new Set(rows.map((row) => row.delegation.id));
				return {
					delegations: delegationIds.size,
					parentGone: !delegationIds.has(E2E_SPLIT_DELEGATION_ID),
					eachAlone: rows.every((row) => row.delegation.members.length === 1)
				};
			},
			{ timeout: 15_000 }
		)
		.toEqual({ delegations: 2, parentGone: true, eachAlone: true });
});
