import { test, expect } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { messagesFixture } from '../seed/messages';

// The paper's header opens its author's card for those who may read it. Reads only, so it shares
// the chats' fixture (e2e/seed/messages.ts).
const fixture = messagesFixture('ui');
const paperUrl = `/dashboard/${fixture.conferenceId}/paperhub/${fixture.paperId}`;
const { care, reviewer } = fixture.team;
const { anna } = fixture.delegates;

test('participant care opens the author’s card from the paper', async ({ page }) => {
	await loginAs(page, fixedTestUser(care.id, fixture.claims(care.id)), { startUrl: paperUrl });

	await page.getByTestId('open-participant-card').click();
	await expect(page).toHaveURL(new RegExp(`userCard=${anna.id}`));
	await expect(page.getByRole('dialog', { name: 'Teilnehmendenkartei' })).toBeVisible();
});

test('a plain reviewer gets no link to the card', async ({ page }) => {
	await loginAs(page, fixedTestUser(reviewer.id, fixture.claims(reviewer.id)), {
		startUrl: paperUrl
	});

	await expect(page.locator('[data-tour="paperhub.paper.content"]')).toBeVisible();
	await expect(page.getByTestId('open-participant-card')).toHaveCount(0);
});
