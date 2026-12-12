import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import {
	E2E_AGENDA_ITEM_ID,
	E2E_CONFERENCE_ID,
	E2E_PAPER_DELEGATE_USER_ID,
	E2E_PAPER_DELEGATION_ID,
	E2E_PAPER_REVIEWER_ID
} from '../seed/seed';

// Everyone who reviews papers (`reviewPapers`) may delete any paper of the conference, submitted
// ones too, from the danger zone on the paper. Its author may delete it only while it is a draft.
// Each run hands in a paper of its own, so a retry never finds the one an earlier attempt deleted.

type GraphQLResult<T = Record<string, unknown>> = {
	data?: T | null;
	errors?: { message: string }[];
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

const CREATE = `mutation ($d: ID!, $i: ID!) {
	createPaper(delegationId: $d, agendaItemId: $i, type: POSITION_PAPER, status: SUBMITTED,
		content: {type: "doc", content: [{type: "paragraph", content: [{type: "text", text: "To be deleted."}]}]}) { id }
}`;
const DELETE = `mutation ($id: ID!) { deletePaper(id: $id) }`;
const EXISTS = `query ($id: ID!) { papers(where: { id: { eq: $id } }) { id } }`;

test('a reviewer deletes a submitted paper its author may no longer delete', async ({
	page,
	browser
}) => {
	await loginAs(page, fixedTestUser(E2E_PAPER_DELEGATE_USER_ID));
	const created = await gql<{ createPaper: { id: string } }>(page, CREATE, {
		d: E2E_PAPER_DELEGATION_ID,
		i: E2E_AGENDA_ITEM_ID
	});
	expect(created.errors, JSON.stringify(created)).toBeUndefined();
	const paperId = created.data?.createPaper.id ?? '';
	expect(paperId).not.toBe('');

	// Handed in, it is no longer its author's to delete
	const refused = await gql(page, DELETE, { id: paperId });
	expect(refused.errors?.[0]?.message, JSON.stringify(refused)).toBeTruthy();

	const reviewerPage = await (await browser.newContext()).newPage();
	await loginAs(reviewerPage, fixedTestUser(E2E_PAPER_REVIEWER_ID), {
		startUrl: `/dashboard/${E2E_CONFERENCE_ID}/paperhub/${paperId}`
	});

	const dangerZone = reviewerPage.locator('[data-tour="paperhub.paper.danger-zone"]');
	await dangerZone.getByRole('button', { name: 'Danger Zone' }).click({ timeout: 15_000 });
	const confirmation = (await dangerZone.locator('.font-mono').textContent())?.trim() ?? '';
	expect(confirmation).not.toBe('');
	await dangerZone.locator('#delete-confirmation').fill(confirmation);
	await dangerZone
		.getByRole('button', { name: /Paper endgültig löschen|Delete Paper Permanently/ })
		.click();
	await reviewerPage.waitForURL(/\/paperhub$/, { timeout: 15_000 });

	const after = await gql<{ papers: { id: string }[] }>(reviewerPage, EXISTS, { id: paperId });
	expect(after.errors, JSON.stringify(after)).toBeUndefined();
	expect(after.data?.papers).toEqual([]);
});
