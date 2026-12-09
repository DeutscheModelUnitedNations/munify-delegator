import { test, expect } from '../support/test';
import { fixedTestUser, loginAs, waitForHydration } from '../support/auth';
import { E2E_DOCUMENTS } from '../seed/documents';

// The documents tab of the postal registration (`team/postal-registration?tab=documents`,
// DocumentsManager): the list is ordered by keyboard (and dragging), the order is kept; the list
// shows each document's attributes as badges, its condition included; the panel beside the text
// edits a field. Conference A of the documents fixture, its content lead.

const d = E2E_DOCUMENTS;

test('the content lead orders the documents and sets when one is asked', async ({ page }) => {
	// signed in right on the page: a key pressed before it hydrated would be lost
	await loginAs(page, fixedTestUser(d.people.contentLeadA), {
		startUrl: `/en/dashboard/${d.conferenceA}/team/postal-registration?tab=documents`
	});
	// the content lead takes in no post: the documents are their one tab
	await expect(page.getByRole('tab')).toHaveText(['Application documents']);

	// nothing is picked at first: the list takes the whole width, no editor beside it
	await expect(page.getByRole('button', { name: 'Change title' })).toHaveCount(0);

	const list = page.getByRole('navigation', { name: /Application documents/ });
	const titles = list.locator('li button .font-medium');
	await expect(titles).toHaveText(['Verbindliche Anmeldung', 'Vertragsbedingungen']);

	// Alt+↓ moves the contract below the terms, and the order stays after a reload
	await list.getByRole('button', { name: /Verbindliche Anmeldung/ }).press('Alt+ArrowDown');
	await expect(titles).toHaveText(['Vertragsbedingungen', 'Verbindliche Anmeldung']);
	await page.reload();
	await waitForHydration(page);
	await expect(titles).toHaveText(['Vertragsbedingungen', 'Verbindliche Anmeldung']);

	// and back, as the fixture has it
	await list.getByRole('button', { name: /Verbindliche Anmeldung/ }).press('Alt+ArrowUp');
	await expect(titles).toHaveText(['Verbindliche Anmeldung', 'Vertragsbedingungen']);

	await list.getByRole('button', { name: /Verbindliche Anmeldung/ }).click();
	// the pen beside the heading edits the title in place; Escape keeps the old one
	await page.getByRole('button', { name: 'Change title' }).click();
	const titleInput = page.getByRole('textbox', { name: 'Title' });
	await expect(titleInput).toHaveValue('Verbindliche Anmeldung');
	await titleInput.fill('Neue Anmeldung');
	await titleInput.press('Escape');
	await expect(page.getByRole('heading', { name: 'Verbindliche Anmeldung' })).toBeVisible();

	// no settings beside the text: whom it asks follows from its fields
	const editor = page.getByRole('region', { name: 'Verbindliche Anmeldung' });
	await expect(editor.getByText('Settings', { exact: true })).toHaveCount(0);

	// whether guardians sign is the document's switch, saved like the title and kept on reload
	const guardians = page.getByRole('checkbox', { name: "Minors need their guardians' signature" });
	await expect(guardians).toBeChecked();
	await guardians.uncheck();
	await expect(page.getByTestId('document-save-state')).toContainText('Saved');
	await page.reload();
	await waitForHydration(page);
	await expect(guardians).not.toBeChecked();
	await guardians.check();
	await expect(page.getByTestId('document-save-state')).toContainText('Saved');

	// with no field picked, the column beside the text offers what to insert, no field panel
	await expect(page.getByRole('region', { name: 'Fields' })).toBeVisible();
	await expect(page.getByRole('complementary', { name: 'Settings of the selection' })).toHaveCount(
		0
	);

	// nothing was changed, so nothing waits to be saved
	await expect(page.getByTestId('document-save-state')).toContainText('Saved');
});
