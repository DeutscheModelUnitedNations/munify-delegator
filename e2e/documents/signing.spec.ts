import { test, expect } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { E2E_DOCUMENTS } from '../seed/documents';

// Signing application documents in the app (`dashboard/[conferenceId]/documents/`,
// docs/plans/digital-documents.md): the frame (info, details, age), a document's text
// with its required field, then its signing step: the answers and the typed name with a drawn signature.

const d = E2E_DOCUMENTS;

test('a delegate of age signs the contract in the app', async ({ page }) => {
	// signed in right on the page: a click before it hydrated would be lost
	await loginAs(page, fixedTestUser(d.people.signerC), {
		startUrl: `/en/dashboard/${d.conferenceC}/documents`
	});

	await page.getByRole('button', { name: "Let's start" }).click();
	await page.getByRole('button', { name: 'My details are correct' }).click();
	await page.getByRole('button', { name: "Yes, that's right" }).click();

	const fill = page.getByTestId('document-fill');
	// the placeholder prints the name from the profile
	await expect(fill).toContainText('Sina Signer');

	// the required checkbox holds the document back until it is ticked
	const next = fill.getByRole('button', { name: 'Next' });
	await expect(next).toBeDisabled();
	await expect(fill.getByRole('status')).toContainText('1 still open');
	await fill.getByLabel('Ich nehme die Bedingungen an.').check();
	await expect(next).toBeEnabled();
	await next.click();

	// signing is a step of its own
	const signing = page.getByTestId('document-sign');

	// labelled as the conference says, not with the default
	const sign = signing.getByRole('button', { name: d.signButtonLabelC });
	await expect(sign).toBeDisabled();
	// the name comes from the profile, printed under the signature line
	await expect(signing.getByTestId('signature-name')).toHaveText('Sina Signer');

	const pad = signing.getByTestId('signature-pad');
	// the mouse draws at viewport coordinates: the pad has to be on screen
	await pad.scrollIntoViewIfNeeded();
	const box = await pad.boundingBox();
	if (!box) throw new Error('the signature pad is not on screen');
	await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.6);
	await page.mouse.down();
	await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.4, { steps: 8 });
	await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.6, { steps: 8 });
	await page.mouse.up();

	await sign.click();
	const done = page.getByTestId('documents-done');
	await expect(done).toContainText('Verbindliche Anmeldung C');

	// everything signed comes as one PDF, once the signature's own is rendered
	const pdf = done.getByTestId('signed-documents-pdf');
	await expect(pdf).toBeVisible({ timeout: 30_000 });
	const download = page.waitForEvent('download');
	await pdf.click();
	const file = await download;
	expect(file.suggestedFilename()).toBe('Application documents - Sina Signer.pdf');
	const bytes = await (await file.createReadStream()).toArray();
	expect(Buffer.concat(bytes).subarray(0, 5).toString()).toBe('%PDF-');
});

test('another name than the profile’s is refused', async ({ page }) => {
	await loginAs(page, fixedTestUser(d.people.signerC));
	const response = await page.request.post('/api/graphql', {
		headers: { 'x-locale': 'en' },
		data: {
			query: `mutation ($id: ID!, $version: ID!) {
				signDocument(documentId: $id, versionId: $version, answers: {}, signerName: "Someone Else") { signedAt }
			}`,
			variables: { id: d.documents.contractC, version: d.versions.contractC }
		}
	});
	const body = await response.json();
	expect(body.errors?.[0]?.extensions?.code).toMatch(/INVALID_INPUT|CONFLICT/);
});
