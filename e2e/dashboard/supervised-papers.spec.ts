import { test, expect } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import {
	E2E_SUPERVISED_PAPERS_CONFERENCE_ID,
	E2E_SUPERVISED_PAPERS_PEOPLE
} from '../seed/supervisedPapers';

// A supervisor reads every submitted paper of a delegation they supervise, but only the people of
// it they supervise. The delegation card counts papers per supervised member; a paper by a member
// the supervisor may not read failed the card's whole query ("Cannot return null for non-nullable
// field Paper.author"). The fixture is e2e/seed/supervisedPapers.ts.

test('a supervisor sees the delegation card although a member they do not supervise wrote a paper', async ({
	page
}) => {
	const { paula, sven, theo } = E2E_SUPERVISED_PAPERS_PEOPLE;
	await loginAs(page, fixedTestUser(theo.id), {
		startUrl: `/dashboard/${E2E_SUPERVISED_PAPERS_CONFERENCE_ID}`
	});

	const svenRow = page.getByRole('row').filter({ hasText: `${sven.given} ${sven.family}` });
	await expect(svenRow).toBeVisible({ timeout: 15_000 });
	// Sven's own paper, not Paula's
	await expect(svenRow.locator('.badge').getByText('1', { exact: true })).toBeVisible();

	// Paula stays a hidden member: the fix reads no more of her than before
	await expect(page.getByText('Verstecktes Mitglied')).toBeVisible();
	await expect(page.getByText(paula.family)).toHaveCount(0);
});
