import { test, expect } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { E2E_REVIEWER_EDITS, E2E_REVIEWER_EDITS_TEXT } from '../seed/reviewerEdits';

const e = E2E_REVIEWER_EDITS;
const reviewer = fixedTestUser(e.reviewer.id, {
	given_name: e.reviewer.givenName,
	family_name: e.reviewer.familyName
});
const paperUrl = (paperId: string) => `/dashboard/${e.conference}/paperhub/${paperId}`;

// #544: the next paper stayed on its skeleton after the jump
test('after a review, the reviewer jumps to the next paper of the agenda item', async ({
	page
}) => {
	await loginAs(page, reviewer, { startUrl: paperUrl(e.papers.first) });

	const comments = page.locator('[data-tour="paperhub.review.comments"] [contenteditable="true"]');
	await expect(comments).toBeVisible({ timeout: 15_000 });
	// the reviewer sees that this is the author's first conference
	await expect(page.getByTestId('author-conference-number')).toHaveText(/Erste Konferenz/);
	await comments.fill('Bitte noch die Quellen ergänzen.');
	await page.getByRole('button', { name: /bewertung abgeben|submit review/i }).click();
	await page
		.locator('.modal-action')
		.getByRole('button', { name: /bewertung abgeben|submit review/i })
		.click();

	// The first review of the queue unlocks a flag piece (the seed removes earlier reviews), and its
	// modal covers "next". A retry finds the piece already found and no modal. Both open in the
	// same update, so once "next" shows it is decided whether the modal is there.
	const next = page.locator('[data-tour="paperhub.review.next"]');
	await expect(next).toBeVisible({ timeout: 15_000 });
	const pieceFound = page.getByRole('dialog').filter({ hasText: /stück gefunden|piece found/i });
	if (await pieceFound.isVisible()) {
		await pieceFound.getByRole('button', { name: /weiter bewerten|continue reviewing/i }).click();
		await expect(pieceFound).toBeHidden();
	}

	await next.click();
	await page.waitForURL(new RegExp(`/paperhub/${e.papers.next}$`), { timeout: 15_000 });

	await expect(
		page.locator('[data-tour="paperhub.paper.content"]').getByText(E2E_REVIEWER_EDITS_TEXT.next)
	).toBeVisible({ timeout: 15_000 });
	await expect(page.locator('#review')).toBeVisible();
});

test("a reviewer's edit is saved as theirs and ends the edit", async ({ browser }) => {
	const reviewerPage = await (await browser.newContext()).newPage();
	await loginAs(reviewerPage, reviewer, { startUrl: paperUrl(e.papers.edited) });

	const actions = reviewerPage.locator('[data-tour="paperhub.paper.actions"]');
	await actions.getByRole('button', { name: 'Bearbeiten' }).click();
	// one save, none of the author's draft and submit buttons
	const save = actions.getByRole('button', { name: 'Änderungen speichern' });
	await expect(save).toBeDisabled();
	await expect(actions.getByRole('button', { name: /einreichen|entwurf/i })).toHaveCount(0);

	const editor = reviewerPage
		.locator('[data-tour="paperhub.paper.content"] [contenteditable="true"]')
		.first();
	await editor.click();
	await reviewerPage.keyboard.press('End');
	await reviewerPage.keyboard.type(' Ergänzt vom Team.');
	await save.click();

	// back to the paper and the review form
	await expect(actions.getByRole('button', { name: 'Bearbeiten' })).toBeVisible({
		timeout: 15_000
	});
	await expect(
		reviewerPage.locator('[data-tour="paperhub.paper.content"] [contenteditable="true"]')
	).toHaveCount(0);
	await expect(reviewerPage.locator('[data-tour="paperhub.review.submit"]')).toBeVisible();

	// the team reads who edited it; the version is not a second submission
	const name = `${e.reviewer.givenName} ${e.reviewer.familyName}`;
	const history = reviewerPage.locator('[data-tour="paperhub.paper.history"]');
	await expect(history.getByText(`Version 2 bearbeitet von ${name}`)).toBeVisible();
	await expect(history.locator('.badge', { hasText: 'Bearbeitet' })).toHaveCount(1);
	await expect(history.locator('.badge', { hasText: 'Eingereicht' })).toHaveCount(1);

	// the author reads that the team edited it, not who
	const authorPage = await (await browser.newContext()).newPage();
	await loginAs(authorPage, fixedTestUser(e.delegates.edited), {
		startUrl: paperUrl(e.papers.edited)
	});
	await expect(
		authorPage
			.locator('[data-tour="paperhub.paper.history"]')
			.getByText('Version 2 von einem Teammitglied bearbeitet')
	).toBeVisible({ timeout: 15_000 });
	await expect(authorPage.getByText(name)).toHaveCount(0);
});
