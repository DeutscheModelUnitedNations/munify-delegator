import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { DOCUMENT_RESET } from '../seed/documentReset';
import { graphql } from '../support/graphql';

// Starting the documents over: possible until the person downloads their guardian sheet, which
// asks first, as it fixes their answers; afterwards the reset is gone and the API refuses it.

const { conferenceId } = DOCUMENT_RESET;
const documentsPage = `/dashboard/${conferenceId}/documents`;

const ownSignatures = (page: Page) =>
	graphql<{
		conferenceParticipants: {
			documentSignatures: { invalidatedReason: string | null }[];
			guardianSheets: { supersededAt: string | null }[];
		}[];
	}>({
		page,
		query: `query ($c: ID!) {
			conferenceParticipants(where: { conferenceId: { eq: $c } }) {
				documentSignatures { invalidatedReason }
				guardianSheets { supersededAt }
			}
		}`,
		variables: { c: conferenceId },
		locale: 'de'
	});

test.describe.configure({ mode: 'serial' });

test('a minor resets their documents before downloading the sheet and starts over', async ({
	page
}) => {
	await loginAs(page, fixedTestUser(DOCUMENT_RESET.ritaId), { startUrl: documentsPage });
	const reset = page.getByTestId('documents-reset');
	await expect(reset).toBeVisible();

	await reset.getByRole('button', { name: 'Alles zurücksetzen' }).click();
	const dialog = page.getByRole('dialog', { name: 'Anmeldeunterlagen zurücksetzen?' });
	await dialog.getByRole('button', { name: 'Zurücksetzen', exact: true }).click();

	// back at the start: nothing passed, nothing signed, nothing to reset
	await expect(reset).toHaveCount(0);
	await expect(page.getByTestId('guardian-address')).toHaveCount(0);
	const [participant] = (await ownSignatures(page)).data?.conferenceParticipants ?? [];
	expect(participant.documentSignatures).toEqual([{ invalidatedReason: 'RESET' }]);
	expect(participant.guardianSheets[0].supersededAt).not.toBeNull();
});

test('the first download asks before fixing the answers, and the reset is gone after', async ({
	page
}) => {
	await loginAs(page, fixedTestUser(DOCUMENT_RESET.fridaId), { startUrl: documentsPage });
	await expect(page.getByTestId('documents-reset')).toBeVisible();
	await page.getByTestId('guardian-address').getByRole('button', { name: 'Weiter' }).click();

	const post = page.getByTestId('guardian-post');
	await post.getByTestId('guardian-sheet-download').click();
	const dialog = page.getByRole('dialog', { name: 'Angaben festschreiben?' });
	// cancelling downloads nothing and keeps the reset
	await dialog.getByRole('button', { name: 'Abbruch' }).click();
	await expect(page.getByTestId('documents-reset')).toBeVisible();

	await post.getByTestId('guardian-sheet-download').click();
	const download = page.waitForEvent('download');
	await dialog.getByRole('button', { name: 'Herunterladen' }).click();
	await download;
	await expect(page.getByTestId('documents-reset')).toHaveCount(0);
});

test('after a download the reset is refused', async ({ page }) => {
	await loginAs(page, fixedTestUser(DOCUMENT_RESET.fritzId), { startUrl: documentsPage });
	await expect(page.getByTestId('guardian-address')).toBeVisible();
	await expect(page.getByTestId('documents-reset')).toHaveCount(0);

	const result = await graphql({
		page,
		query: `mutation ($c: ID!) { resetMyDocuments(conferenceId: $c) { id } }`,
		variables: { c: conferenceId },
		locale: 'de'
	});
	expect(result.errors?.[0]?.extensions?.code).toBe('CONFLICT');
});
