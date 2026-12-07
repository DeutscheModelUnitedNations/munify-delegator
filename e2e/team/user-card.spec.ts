import { test, expect } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import {
	E2E_CONFERENCE_ID,
	E2E_MGMT_ADMIN_ID,
	E2E_MGMT_TARGET_FAMILY_NAME,
	E2E_MGMT_TARGET_USER_ID,
	E2E_PAYMENT_ADMIN_ID
} from '../seed/seed';

// Only reads, so it shares the management target with the specs that change it.
test('the user card opens on what is to do and keeps the person beside every tab', async ({
	page
}) => {
	await loginAs(page, fixedTestUser(E2E_MGMT_ADMIN_ID), {
		startUrl: `/dashboard/${E2E_CONFERENCE_ID}/team/participants?userCard=${E2E_MGMT_TARGET_USER_ID}`
	});

	const card = page.getByRole('dialog').filter({ has: page.getByRole('tablist') });
	const opened = card.getByRole('tab', { name: /formalitäten|formalities/i });
	await expect(opened).toHaveAttribute('aria-selected', 'true', { timeout: 15_000 });
	await expect(card.getByRole('tab', { name: /übersicht|overview/i })).toHaveCount(0);

	const person = card.getByRole('complementary');
	const name = person.getByRole('heading', {
		name: new RegExp(E2E_MGMT_TARGET_FAMILY_NAME, 'i')
	});
	for (const tab of [/formalitäten|formalities/i, /verlauf|history/i]) {
		await card.getByRole('tab', { name: tab }).click();
		await expect(name).toBeVisible();
	}

	// the details read as text, not as a form
	// a pattern sees the text as it is in the page, with the space around it
	for (const label of [/^\s*(adresse|address)\s*$/i, /^\s*(anmeldename|username)\s*$/i])
		await expect(person.getByText(label)).toBeVisible();
	await expect(person.locator('input, select, textarea')).toHaveCount(0);
});

test('opening and closing the user card are steps in the browser history', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_MGMT_ADMIN_ID), {
		startUrl: `/dashboard/${E2E_CONFERENCE_ID}/team/participants?userCard=${E2E_MGMT_TARGET_USER_ID}`
	});

	const card = page.getByRole('dialog').filter({ has: page.getByRole('tablist') });
	await expect(card).toBeVisible({ timeout: 15_000 });

	await card.getByRole('button', { name: /^(schließen|close)$/i }).click();
	await expect(card).toBeHidden();
	await expect(page).not.toHaveURL(/userCard=/);

	await page.goBack();
	await expect(page).toHaveURL(new RegExp(`userCard=${E2E_MGMT_TARGET_USER_ID}`));
	await expect(card).toBeVisible();

	await page.goForward();
	await expect(card).toBeHidden();
});

test("participant care reads a teammate's login changes without the Login tab", async ({
	page
}) => {
	// A teammate is nobody participant care may act as, so their login stays out of reach, while the
	// history of changes to it is still for participant care to read
	await loginAs(page, fixedTestUser(E2E_MGMT_ADMIN_ID), {
		startUrl: `/dashboard/${E2E_CONFERENCE_ID}/team/participants?userCard=${E2E_PAYMENT_ADMIN_ID}`
	});

	const card = page.getByRole('dialog').filter({ has: page.getByRole('tablist') });
	const history = card.getByRole('tab', { name: /verlauf|history/i });
	await expect(history).toBeVisible({ timeout: 15_000 });
	await expect(card.getByRole('tab', { name: /^\s*login\s*$/i })).toHaveCount(0);

	await history.click();
	await expect(
		card.getByRole('heading', { name: /änderungen am login|changes to the login/i })
	).toBeVisible();
});
