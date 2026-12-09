import { test, expect } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { E2E_CITE_FIND, E2E_CITE_FIND_QUOTE } from '../seed/citeFind';

// "Find in paper" on a review's quote highlights the passage in the paper. The author's view of the
// paper is editable, and its editor used to redraw the highlight away at once.

const e = E2E_CITE_FIND;
const paperUrl = `/dashboard/${e.conference}/paperhub/${e.paper}`;

const viewers = [
	{ who: 'the author, in the editable paper', user: fixedTestUser(e.author) },
	{
		who: 'the reviewer, in the read-only paper',
		user: fixedTestUser(e.reviewer.id, {
			given_name: e.reviewer.givenName,
			family_name: e.reviewer.familyName
		})
	}
];

for (const { who, user } of viewers) {
	test(`a review's quote is highlighted for ${who}`, async ({ page }) => {
		await loginAs(page, user, { startUrl: paperUrl });

		const quote = page.locator('blockquote', { hasText: E2E_CITE_FIND_QUOTE });
		await expect(quote).toBeVisible({ timeout: 15_000 });
		await quote.getByRole('button', { name: /im papier finden|find in paper/i }).click();

		const highlight = page.locator('[data-tour="paperhub.paper.content"] .cite-highlight');
		await expect(highlight.first()).toBeVisible();
		// the bold part too: the highlight runs across the marks
		await expect(highlight.filter({ hasText: 'sauberes Trinkwasser' })).toHaveCount(1);
		await expect(highlight.filter({ hasText: 'für alle Schulen.' })).toHaveCount(1);
		// a highlight is no change to the paper
		await expect(page.getByText(/Änderungen noch nicht gespeichert|Changes not saved/)).toHaveCount(
			0
		);
		// and it fades again
		await expect(highlight).toHaveCount(0, { timeout: 5_000 });
	});
}
