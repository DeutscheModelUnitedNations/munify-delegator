import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs, waitForHydration } from '../support/auth';
import {
	E2E_PAPER_TYPES_CONFERENCE_ID,
	E2E_PAPER_TYPES_DELEGATION_ID,
	E2E_PAPER_TYPES_INTRODUCTION_PAPER_ID,
	E2E_PAPER_TYPES_NSA_DELEGATE_ID,
	E2E_PAPER_TYPES_PM_ID
} from '../seed/paperTypes';
import { codeOf } from '../support/errors';

// Which papers delegates may start is set per conference and role kind (`#lib/helpers/paperTypes`).
// The fixture conference starts with the defaults of a new one: a non-state actor writes position
// papers only. One run switches introduction papers on, so the tests run in order.
test.describe.configure({ mode: 'serial' });

const paperhub = `/dashboard/${E2E_PAPER_TYPES_CONFERENCE_ID}/paperhub`;

type GqlResult<T> = {
	data?: T | null;
	errors?: { message: string; extensions?: object }[];
};

async function gql<T>(page: Page, query: string, variables: Record<string, unknown>) {
	const res = await page.request.post('/api/graphql', {
		headers: { 'x-locale': 'en' },
		data: { query, variables }
	});
	return (await res.json()) as GqlResult<T>;
}

function createIntroductionPaper(page: Page) {
	return gql<{ createPaper: { id: string } }>(
		page,
		`mutation ($d: ID!) {
			createPaper(delegationId: $d, type: INTRODUCTION_PAPER, content: {type: "doc", content: [{type: "paragraph"}]}, status: DRAFT) { id }
		}`,
		{ d: E2E_PAPER_TYPES_DELEGATION_ID }
	);
}

/** The cards under "Submit a paper", by the paper type they name. */
function createSection(page: Page) {
	return page.locator('[data-tour="paperhub.create"]');
}

test('a non-state actor is offered only the types the conference takes', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_PAPER_TYPES_NSA_DELEGATE_ID), { startUrl: paperhub });
	const create = createSection(page);
	await expect(create.getByText(/^Positionspapier$|^Position paper$/)).toBeVisible({
		timeout: 15_000
	});
	await expect(create.getByText(/^Vorstellungspapier$|^Introduction paper$/)).toHaveCount(0);
	await expect(create.getByText(/^Arbeitspapier$|^Working paper$/)).toHaveCount(0);
	await expect(create.getByRole('link', { name: /erstellen|create/i })).toHaveCount(1);

	// The introduction paper written before stays listed and opens
	await expect(
		page.locator(`a[href$="/paperhub/${E2E_PAPER_TYPES_INTRODUCTION_PAPER_ID}"]`).first()
	).toBeAttached();
});

test('a link to a type that is off falls back to one that is on', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_PAPER_TYPES_NSA_DELEGATE_ID), {
		startUrl: `${paperhub}/newPaper?type=INTRODUCTION_PAPER`
	});
	const type = page.locator('select[name="type"]');
	await expect(type).toHaveValue('POSITION_PAPER', { timeout: 15_000 });
	await expect(type.locator('option[value="INTRODUCTION_PAPER"]')).toHaveCount(0);
});

test('the working paper page says the conference takes none from the role', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_PAPER_TYPES_NSA_DELEGATE_ID), {
		startUrl: `${paperhub}/newResolution`
	});
	await expect(
		page.getByText(/keine neuen Papiere dieser Art|no new papers of this type/i)
	).toBeVisible({ timeout: 15_000 });
	await expect(page.getByRole('button', { name: /einreichen|submit/i })).toHaveCount(0);
});

test('the API refuses a type that is off', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_PAPER_TYPES_NSA_DELEGATE_ID), { startUrl: paperhub });
	const refused = await createIntroductionPaper(page);
	expect(codeOf(refused), JSON.stringify(refused)).toBe('FORBIDDEN');
	expect(refused.errors?.[0]?.message).toMatch(/no new papers of this type/);
});

test('project management switches introduction papers on, and the delegate may write them', async ({
	page
}) => {
	await loginAs(page, fixedTestUser(E2E_PAPER_TYPES_PM_ID), {
		startUrl: `/dashboard/${E2E_PAPER_TYPES_CONFERENCE_ID}/team/configuration?tab=status`
	});
	await waitForHydration(page);
	const section = page.locator('[data-tour="team.configuration.paper-types"]');
	await expect(section.locator('input[name="nsaIntroductionPapers"]')).not.toBeChecked({
		timeout: 15_000
	});
	await expect(section.locator('input[name="nsaPositionPapers"]')).toBeChecked();
	await expect(section.locator('input[name="nationWorkingPapers"]')).toBeChecked();

	const switched = await gql<{ updateConference: { nsaIntroductionPapers: boolean } }>(
		page,
		`mutation ($id: ID!) { updateConference(id: $id, nsaIntroductionPapers: true) { nsaIntroductionPapers } }`,
		{ id: E2E_PAPER_TYPES_CONFERENCE_ID }
	);
	expect(switched.errors, JSON.stringify(switched)).toBeUndefined();
	expect(switched.data?.updateConference.nsaIntroductionPapers).toBe(true);

	await loginAs(page, fixedTestUser(E2E_PAPER_TYPES_NSA_DELEGATE_ID), { startUrl: paperhub });
	await expect(
		createSection(page).getByText(/^Vorstellungspapier$|^Introduction paper$/)
	).toBeVisible({ timeout: 15_000 });
	const created = await createIntroductionPaper(page);
	expect(created.errors, JSON.stringify(created)).toBeUndefined();
});
