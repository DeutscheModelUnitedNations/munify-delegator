import { test, expect } from '../support/test';
import { fixedTestUser, loginAs, waitForHydration } from '../support/auth';
import { E2E_POINTS, E2E_POINTS_TITLES } from '../seed/discussionPoints';

// Starting a paper the delegation already has (same type, same agenda item) points the author at
// the existing one instead. Reads only: reuses the points-for-discussion fixture, whose delegate
// wrote a submitted position paper on the first agenda item and none on the second.

const C = E2E_POINTS.conference;

test('a new paper on an agenda item the delegation already wrote on links the existing paper', async ({
	page
}) => {
	await loginAs(page, fixedTestUser(E2E_POINTS.people.delegate), {
		startUrl: `/dashboard/${C}/paperhub/newPaper?type=POSITION_PAPER`
	});
	await waitForHydration(page);
	const notice = page.getByTestId('existing-paper-notice');
	const agendaItem = page.locator('select[name="agendaItemId"]');

	await agendaItem.selectOption({ label: E2E_POINTS_TITLES.withPoints });
	await expect(notice).toContainText(`EPC: ${E2E_POINTS_TITLES.withPoints}`);
	await expect(
		notice.getByRole('link', { name: /Zum vorhandenen Papier|Open the existing paper/ })
	).toHaveAttribute('href', new RegExp(`/dashboard/${C}/paperhub/${E2E_POINTS.paper}$`));

	// no paper of the delegation on the other agenda item: no notice, and the form stays usable
	await agendaItem.selectOption({ label: E2E_POINTS_TITLES.withoutPoints });
	await expect(notice).toHaveCount(0);
});
