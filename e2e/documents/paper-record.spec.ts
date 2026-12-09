import { test, expect } from '../support/test';
import { fixedTestUser, loginAs, waitForHydration } from '../support/auth';
import { E2E_DOCUMENTS } from '../seed/documents';

// The paper registration's record (migration `digital_documents`): a document asking nobody, with a
// PAPER signature holding what was recorded. Participant care reads it on the person's card, the
// person is asked nothing. Conference B of the documents fixture.

const d = E2E_DOCUMENTS;

test('participant care reads the recorded photo status on the card', async ({ page }) => {
	await loginAs(page, fixedTestUser(d.people.careB));
	await page.goto(`/en/dashboard/${d.conferenceB}/team/user/${d.people.delegateB}`);
	await waitForHydration(page);
	await page.getByRole('tab', { name: /formalities/i }).click();

	const row = page.getByRole('listitem').filter({ hasText: 'Papieranmeldung (bisher)' });
	await expect(row).toContainText('on paper');
	// a record asks nobody: its status is only read, there is nothing to mark
	await expect(row).toContainText('not required');
	await expect(row.getByRole('button', { name: /^Papieranmeldung \(bisher\):/ })).toHaveCount(0);

	// the row's head opens what was recorded
	await row.getByRole('button', { name: 'Answers: Papieranmeldung (bisher)' }).click();
	const answers = row.getByRole('definition');
	await expect(row.getByRole('term').filter({ hasText: 'Fotostatus' })).toBeVisible();
	await expect(answers.filter({ hasText: 'Teilweise erlaubt' })).toBeVisible();
	// fields without a recorded value are left out
	await expect(row.getByRole('term').filter({ hasText: 'Vertrag' })).toHaveCount(0);
});

test('the delegate is asked nothing by the record', async ({ page }) => {
	await loginAs(page, fixedTestUser(d.people.delegateB));
	await page.goto(`/en/dashboard/${d.conferenceB}/documents`);
	await waitForHydration(page);
	await expect(page.getByText('Papieranmeldung (bisher)')).toHaveCount(0);
});
