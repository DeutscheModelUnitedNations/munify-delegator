import { test, expect } from '../support/test';
import { fixedTestUser, loginAs, waitForHydration } from '../support/auth';
import { E2E_PAPER_CARE_ID, E2E_PAPER_CONFERENCE_ID } from '../seed/paperScanning';

// The postal registration on a phone: three tabs (the application documents, scanning pages,
// files), the one used last opened again.

const page_ = `/dashboard/${E2E_PAPER_CONFERENCE_ID}/team/postal-registration`;

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

test('each job has its tab, and the page opens on the one used last', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_PAPER_CARE_ID), { startUrl: page_ });
	await waitForHydration(page);
	const tab = (name: RegExp) => page.getByRole('tab', { name });

	// taking in files first, nothing used before
	await expect(tab(/^(dateien|files)$/i)).toHaveAttribute('aria-selected', 'true');
	await expect(tab(/anmeldeunterlagen|application documents/i)).toBeVisible();

	// scanning pages: the camera
	await tab(/seiten scannen|scan pages/i).click();
	await expect(page.getByRole('button', { name: /kamera starten|start camera/i })).toBeVisible();

	// files: one button on a phone, the explanation folded away, no folder to watch
	await tab(/^(dateien|files)$/i).click();
	await expect(page.getByText(/dateien auswählen|choose files/i)).toBeVisible();
	await expect(page.getByText(/zieh pdfs|drag pdfs|drop pdfs/i)).toBeHidden();
	await expect(page.getByRole('button', { name: /ordner überwachen|watch a folder/i })).toHaveCount(
		0
	);

	// the documents, then opened again without the link naming the tab
	await tab(/anmeldeunterlagen|application documents/i).click();
	await expect(
		page.getByRole('navigation', { name: /anmeldeunterlagen|application documents/i })
	).toBeVisible();
	await page.goto(page_);
	await waitForHydration(page);
	await expect(tab(/anmeldeunterlagen|application documents/i)).toHaveAttribute(
		'aria-selected',
		'true'
	);
});
