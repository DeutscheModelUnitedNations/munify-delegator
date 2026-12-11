import { test, expect } from '../support/test';
import { fixedTestUser, loginAs, waitForHydration } from '../support/auth';
import { E2E_POINTS, E2E_POINTS_TITLES } from '../seed/discussionPoints';

// Starting a paper the author already wrote (same type, same agenda item) points them at it
// instead. Reads only: reuses the points-for-discussion fixture, whose delegate wrote a submitted
// position paper on the first agenda item and none on the second.

const C = E2E_POINTS.conference;

test('a new paper on an agenda item the author already wrote on links their paper', async ({
	page
}) => {
	await loginAs(page, fixedTestUser(E2E_POINTS.people.delegate), {
		startUrl: `/dashboard/${C}/paperhub/newPaper?type=POSITION_PAPER`
	});
	await waitForHydration(page);
	const notice = page.getByTestId('existing-paper-notice');
	const agendaItem = page.locator('select[name="agendaItemId"]');

	await agendaItem.selectOption({ label: E2E_POINTS_TITLES.withPoints });
	await expect(notice).toContainText(`EPC: ${E2E_POINTS_TITLES.withPoints}`);
	await expect(
		notice.getByRole('link', { name: /Zum vorhandenen Papier|Open the existing paper/ })
	).toHaveAttribute('href', new RegExp(`/dashboard/${C}/paperhub/${E2E_POINTS.paper}$`));

	// no paper of theirs on the other agenda item: no notice, and the form stays usable
	await agendaItem.selectOption({ label: E2E_POINTS_TITLES.withoutPoints });
	await expect(notice).toHaveCount(0);
});

test('saving a second paper on the same agenda item asks first and offers the existing one', async ({
	page
}) => {
	await loginAs(page, fixedTestUser(E2E_POINTS.people.delegate), {
		startUrl: `/dashboard/${C}/paperhub/newPaper?type=POSITION_PAPER`
	});
	await waitForHydration(page);
	await page.locator('select[name="agendaItemId"]').selectOption({
		label: E2E_POINTS_TITLES.withPoints
	});
	await page.locator('[contenteditable="true"]').first().fill('A second paper on the same topic.');

	// either save opens the warning; nothing is created yet (the test cancels, so it changes no data)
	await page.getByRole('button', { name: /^(Entwurf speichern|Save draft)$/ }).click();
	const modal = page.getByTestId('existing-paper-modal');
	await expect(modal).toBeVisible();
	await expect(modal).toContainText(`EPC: ${E2E_POINTS_TITLES.withPoints}`);
	await expect(
		modal.getByRole('link', {
			name: /Mein vorhandenes Papier bearbeiten|Edit my existing paper/
		})
	).toHaveAttribute('href', new RegExp(`/dashboard/${C}/paperhub/${E2E_POINTS.paper}$`));
	await expect(modal.getByTestId('existing-paper-ask-team')).toContainText(
		/Teilnehmendenbetreuung|Participant care/
	);

	// a second paper needs the "I understand" box ticked
	const anyway = page.getByRole('button', {
		name: /Trotzdem zweites Papier speichern|Save a second paper anyway/
	});
	await expect(anyway).toBeDisabled();
	await modal.getByRole('checkbox').check();
	await expect(anyway).toBeEnabled();

	// cancelling closes it; the next attempt starts unticked again
	await page
		.getByRole('dialog')
		.getByRole('button', { name: /^(Abbruch|Cancel)$/ })
		.click();
	await expect(modal).toHaveCount(0);
	await page.getByRole('button', { name: /^(Papier einreichen|Submit paper)$/ }).click();
	await expect(modal).toBeVisible();
	await expect(modal.getByRole('checkbox')).not.toBeChecked();
	await expect(
		page.getByRole('button', {
			name: /Trotzdem zweites Papier einreichen|Submit a second paper anyway/
		})
	).toBeDisabled();
});
