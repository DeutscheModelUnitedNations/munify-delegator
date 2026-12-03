import { test, expect } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { E2E_POINTS } from '../seed/discussionPoints';

// A paper that does not exist (or that the caller may not read) is a 404 with its own message,
// on a full load and on a navigation, not a 500 (#577). Reads only, so it shares a fixture.

const C = E2E_POINTS.conference;
const missingPaper = `/dashboard/${C}/paperhub/no-such-paper-e2e`;

test('a missing paper answers 404 instead of failing the page', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_POINTS.people.delegate), {
		startUrl: `/dashboard/${C}/paperhub/${E2E_POINTS.paper}`
	});

	const response = await page.goto(missingPaper);
	expect(response?.status()).toBe(404);
	await expect(
		page.getByText('Dieses Paper wurde nicht gefunden, oder du hast keinen Zugriff darauf.')
	).toBeVisible();
});
