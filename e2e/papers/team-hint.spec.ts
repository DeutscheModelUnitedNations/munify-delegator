import { test, expect } from '../support/test';
import { fixedTestUser, loginAs, waitForHydration } from '../support/auth';
import { E2E_PAPER_ORDER } from '../seed/paperHubOrder';

// The team view of the paper hub greets with a hint: it starts the tour, leads to the notification
// settings and, once closed, stays closed in this browser. Reads only (the dismissal lives in
// localStorage), so it borrows the paper order fixture.

const C = E2E_PAPER_ORDER.conference;
const reviewer = () => fixedTestUser(E2E_PAPER_ORDER.reviewer);

test('the hint starts the tour, which ends with the notification settings', async ({ page }) => {
	await loginAs(page, reviewer(), { startUrl: `/dashboard/${C}/paperhub` });
	const hint = page.getByTestId('paperhub-team-hint');
	await expect(hint).toBeVisible();

	await hint.getByRole('button', { name: 'Tour starten' }).click();
	const popover = page.locator('.driver-popover');
	await expect(popover).toContainText('Papiere begutachten');

	// Step through to the last step, whichever anchored steps the collapsed page skips
	// Each click waits for the next step's title: while driver.js animates, the popover still
	// shows the previous step, and reading that would click once more, on "Fertig".
	const title = popover.locator('.driver-popover-title');
	const next = popover.getByRole('button', { name: 'Weiter' });
	for (let step = 0; step < 15; step++) {
		const current = (await title.textContent()) ?? '';
		if (current.includes('Nichts verpassen')) break;
		await next.click();
		await expect(title).not.toHaveText(current);
	}
	await expect(title).toHaveText('Nichts verpassen');
	await expect(popover).toContainText('Benachrichtigungen');
});

test('the hint leads to the notification settings', async ({ page }) => {
	await loginAs(page, reviewer(), { startUrl: `/dashboard/${C}/paperhub` });
	await page
		.getByTestId('paperhub-team-hint')
		.getByRole('link', { name: 'Benachrichtigungen einstellen' })
		.click();
	await expect(page).toHaveURL(/\/my-account\/notifications$/);
});

test('a closed hint stays closed after reloading', async ({ page }) => {
	await loginAs(page, reviewer(), { startUrl: `/dashboard/${C}/paperhub` });
	const hint = page.getByTestId('paperhub-team-hint');
	await hint.getByRole('button', { name: 'Hinweis ausblenden' }).click();
	await expect(hint).toHaveCount(0);

	await page.reload();
	await waitForHydration(page);
	await expect(page.locator('[data-tour="paperhub.view.team"]')).toBeVisible();
	await expect(hint).toHaveCount(0);
});
