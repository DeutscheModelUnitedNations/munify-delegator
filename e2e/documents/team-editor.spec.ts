import { test, expect } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { E2E_DOCUMENTS } from '../seed/documents';

// The team's documents page (`team/documents`, DocumentsManager): the list is ordered by keyboard
// (and dragging), the order is kept; the list shows each document's attributes as badges, its
// condition included; the panel beside the text edits a field. Conference A of the documents
// fixture, its content lead.

const d = E2E_DOCUMENTS;

test('the content lead orders the documents and sets when one is asked', async ({ page }) => {
	await loginAs(page, fixedTestUser(d.people.contentLeadA));
	await page.goto(`/en/dashboard/${d.conferenceA}/team/documents`);

	// nothing is picked at first: the list takes the whole width, no editor beside it
	await expect(page.getByRole('button', { name: 'Change title' })).toHaveCount(0);

	const list = page.getByRole('navigation', { name: /Application documents/ });
	const titles = list.locator('li button .font-medium');
	await expect(titles).toHaveText(['Verbindliche Anmeldung', 'Vertragsbedingungen']);

	// Alt+↓ moves the contract below the terms, and the order stays after a reload
	await list.getByRole('button', { name: /Verbindliche Anmeldung/ }).press('Alt+ArrowDown');
	await expect(titles).toHaveText(['Vertragsbedingungen', 'Verbindliche Anmeldung']);
	await page.reload();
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

	// the settings sit folded atop the right column; a rule there asks the document of some only,
	// shown as a badge in the list, and taking it away again leaves the fixture as it was
	await page.getByText('Settings', { exact: true }).click();
	const rules = page.getByRole('group', { name: 'Ask only when' });
	const badges = list
		.getByRole('button', { name: /Verbindliche Anmeldung/ })
		.getByTestId('document-attributes');
	await rules.getByRole('button', { name: 'Add rule' }).click();
	await expect(badges).toContainText('a minor at the conference');
	await rules.getByRole('button', { name: 'Remove rule' }).click();
	await expect(badges).not.toContainText('a minor at the conference');

	// with no field picked, the column beside the text offers what to insert, no field panel
	await expect(page.getByRole('region', { name: 'Fields' })).toBeVisible();
	await expect(page.getByRole('complementary', { name: 'Settings of the selection' })).toHaveCount(
		0
	);

	// nothing was changed, so nothing waits to be saved
	await expect(page.getByTestId('document-save-state')).toContainText('Saved');
});
