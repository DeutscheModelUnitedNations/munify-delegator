import { test, expect } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import {
	E2E_PAPER_ORDER,
	E2E_PAPER_ORDER_TITLES,
	e2ePaperOrderPaperId
} from '../seed/paperHubOrder';

// The reviewers' paper hub draws every committee and topic, papers or not, and lists a topic's
// papers in the default order: submitted, revised, changes requested, accepted, each by its latest
// submission, oldest first. Reads only.

const C = E2E_PAPER_ORDER.conference;

test('the team view shows every topic and sorts its papers by status, then submission', async ({
	page
}) => {
	await loginAs(page, fixedTestUser(E2E_PAPER_ORDER.reviewer), {
		startUrl: `/dashboard/${C}/paperhub`
	});
	await page.getByRole('button', { name: 'E2E Order Committee', exact: false }).click();

	// the topic nobody wrote on is there, and says so once opened
	await page.getByRole('button', { name: E2E_PAPER_ORDER_TITLES.empty, exact: false }).click();
	await expect(page.getByRole('cell', { name: /noch keine Papiere|No papers/ })).toBeVisible();

	await page.getByRole('button', { name: E2E_PAPER_ORDER_TITLES.withPapers, exact: false }).click();
	const table = page.locator('[data-tour="paperhub.team.table"]');
	// no placeholders once the papers are there
	await expect(table.getByTestId('paper-row-placeholder')).toHaveCount(0);
	await expect(table.locator('tbody tr a.link')).toHaveCount(E2E_PAPER_ORDER.expectedOrder.length);

	const hrefs = await table
		.locator('tbody tr a.link')
		.evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));
	expect(hrefs.map((href) => href.split('/').at(-1))).toEqual(
		E2E_PAPER_ORDER.expectedOrder.map(e2ePaperOrderPaperId)
	);
});
