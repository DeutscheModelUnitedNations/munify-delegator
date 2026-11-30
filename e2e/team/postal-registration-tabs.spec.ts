import { test, expect } from '../support/test';
import { fixedTestUser, loginAs, waitForHydration } from '../support/auth';
import {
	E2E_PAPER_ADA_ID,
	E2E_PAPER_CARE_ID,
	E2E_PAPER_CONFERENCE_ID
} from '../seed/paperScanning';

// The postal registration on a phone: three tabs, one for each job, the one used last opened again;
// a person opens as a sheet from below; files are picked with a button.

const page_ = `/dashboard/${E2E_PAPER_CONFERENCE_ID}/team/postal-registration`;

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

test('each job has its tab, and the page opens on the one used last', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_PAPER_CARE_ID), { startUrl: page_ });
	await waitForHydration(page);
	const tab = (name: RegExp) => page.getByRole('tab', { name });

	// checking a person: the search, no placeholder taking the screen
	await expect(tab(/person prüfen|check a person/i)).toHaveAttribute('aria-selected', 'true');
	await expect(page.getByRole('combobox')).toBeVisible();
	await expect(page.getByText(/hier erscheint|appears here/i)).toHaveCount(0);

	// scanning pages: the camera alone, without the search
	await tab(/seiten scannen|scan pages/i).click();
	await expect(page.getByRole('button', { name: /kamera starten|start camera/i })).toBeVisible();
	await expect(page.getByRole('combobox')).toHaveCount(0);

	// files: one button on a phone, the explanation folded away, no folder to watch
	await tab(/^(dateien|files)$/i).click();
	await expect(page.getByText(/dateien auswählen|choose files/i)).toBeVisible();
	await expect(page.getByText(/zieh pdfs|drag pdfs|drop pdfs/i)).toBeHidden();
	await expect(page.getByRole('button', { name: /ordner überwachen|watch a folder/i })).toHaveCount(
		0
	);

	await page.reload();
	await waitForHydration(page);
	await expect(tab(/^(dateien|files)$/i)).toHaveAttribute('aria-selected', 'true');
});

test('a person named in the link opens as a sheet, whatever tab was used last', async ({
	page
}) => {
	await loginAs(page, fixedTestUser(E2E_PAPER_CARE_ID), { startUrl: page_ });
	await waitForHydration(page);
	await page.getByRole('tab', { name: /seiten scannen|scan pages/i }).click();

	await page.goto(`${page_}?queryUserId=${E2E_PAPER_ADA_ID}`);
	await waitForHydration(page);
	await expect(page.getByRole('tab', { name: /person prüfen|check a person/i })).toHaveAttribute(
		'aria-selected',
		'true'
	);
	const sheet = page.getByRole('dialog', { name: /postalische anmeldung|postal registration/i });
	await expect(sheet.getByText(/ada/i).first()).toBeVisible();
	await expect(
		sheet.getByRole('button', { name: /alle bestätigen|confirm all/i })
	).toBeInViewport();

	// closing the sheet leaves the scanner for the next one
	await sheet
		.getByRole('button', { name: /^(schließen|close)/i })
		.last()
		.click();
	await expect(sheet).toHaveCount(0);
	await expect(page).not.toHaveURL(/queryUserId/);
});
