import { test, expect } from '../support/test';
import { fixedTestUser, loginAs, waitForHydration } from '../support/auth';
import {
	E2E_ASSIGNMENT_ADMIN_ID,
	E2E_COMMITTEE_ASSIGN_DELEGATION_ID,
	E2E_CONFERENCE_ID
} from '../seed/seed';

// The sighting shows one application at a time, like a deck of cards: the team turns through it
// with the buttons, the arrow keys or the strip of the whole deck, rating as they go.
test('the sighting turns through the applications one card at a time', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_ASSIGNMENT_ADMIN_ID), {
		startUrl: `/dashboard/${E2E_CONFERENCE_ID}/team/assignment/sighting`
	});

	const position = page.getByTestId('deck-position');
	await expect(position).toHaveText(/^1 (von|of) \d+$/);
	const heading = page.locator('h3').filter({ has: page.locator('i.ph-users, i.ph-user') });
	await expect(heading).toHaveCount(1);
	const first = await heading.innerText();

	await page
		.getByRole('button', { name: /^(weiter|next)\b/i })
		.first()
		.click();
	await expect(position).toHaveText(/^2 (von|of) \d+$/);
	await expect(heading).not.toHaveText(first);

	await page.keyboard.press('ArrowLeft');
	await expect(position).toHaveText(/^1 (von|of) \d+$/);
	await expect(heading).toHaveText(first);

	await page.keyboard.press('ArrowRight');
	await expect(position).toHaveText(/^2 (von|of) \d+$/);

	// The strip jumps to any card, and the card on top survives a reload. The last one of the strip:
	// the assignment spec adds and deletes delegations at the front of this deck while this runs,
	// which moves the cards there and changes their numbers.
	const second = page.url();
	await page
		.getByRole('list', { name: /überblick|glance/i })
		.getByRole('button')
		.last()
		.click();
	await expect(position).not.toHaveText(/^2 (von|of) \d+$/);
	// the next card slides in over the last one
	await expect(heading).toHaveCount(1);
	const jumpedTo = await heading.innerText();
	// The URL holds the card once the deck answered, a moment after the card shows
	await expect(page).not.toHaveURL(second);
	await page.reload();
	await waitForHydration(page);
	await expect(heading).toHaveText(jumpedTo);
});

// Ratings, exclusions and notes live in the database, not in the browser: they come back after a
// reload and colour the card in the strip of the deck. A delegation of its own, since applying a
// draft in the assignment spec creates and deletes delegations at the front of the deck.
test('the sighting keeps ratings, exclusions and notes on the server', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_ASSIGNMENT_ADMIN_ID), {
		startUrl: `/dashboard/${E2E_CONFERENCE_ID}/team/assignment/sighting?application=${E2E_COMMITTEE_ASSIGN_DELEGATION_ID}`
	});
	// the segment inside the button carries the colour; the button is the larger hit area
	const card = page
		.getByRole('list', { name: /überblick|glance/i })
		.locator('button[aria-current="true"] > span');
	await expect(card).toHaveClass(/bg-base-300/);

	await page.getByRole('button', { name: /ausschließen|exclude|disqualif/i }).click();
	await expect(card).toHaveClass(/bg-error/);

	const note = page.getByRole('textbox', { name: /notiz|note/i });
	await note.fill('e2e note');
	await note.blur();
	await expect(note).toHaveValue('e2e note');

	await page.reload();
	await waitForHydration(page);
	await expect(card).toHaveClass(/bg-error/);
	await expect(page.getByRole('textbox', { name: /notiz|note/i })).toHaveValue('e2e note');

	// Undo, so the shared seed stays as it was. Reviews show before they are saved, so wait for
	// the saves themselves: the test ending first would leave the application excluded.
	const saved = () =>
		page.waitForResponse(
			(res) =>
				res.url().includes('/api/graphql') &&
				(res.request().postData() ?? '').includes('upsertAssignmentReview')
		);
	let save = saved();
	await page.getByRole('button', { name: /ausschließen|exclude|disqualif/i }).click();
	await save;
	await expect(card).toHaveClass(/bg-base-300/);
	save = saved();
	await page.getByRole('textbox', { name: /notiz|note/i }).fill('');
	await page.getByRole('textbox', { name: /notiz|note/i }).blur();
	await save;
});

// The deck, its filters, the slider and the search are the backend's: only a window of the deck
// and the card on top are ever loaded.
test('the sighting seeks, filters and searches in the backend', async ({ page }) => {
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(error.message));
	await loginAs(page, fixedTestUser(E2E_ASSIGNMENT_ADMIN_ID), {
		startUrl: `/dashboard/${E2E_CONFERENCE_ID}/team/assignment/sighting`
	});
	const position = page.getByTestId('deck-position');
	await expect(position).toHaveText(/^1 (von|of) \d+$/);
	const heading = page.locator('h3').filter({ has: page.locator('i.ph-users, i.ph-user') });
	const first = await heading.innerText();

	// the slider seeks to a place in the deck
	await page.getByRole('slider').fill('3');
	await expect(position).toHaveText(/^3 (von|of) \d+$/);
	await expect(heading).not.toHaveText(first);

	// a status filter narrows the deck: nothing is flagged in the seed
	await page.getByLabel(/status/i).selectOption('flagged');
	await expect(page.getByText(/keine bewerbungen|no applications/i).first()).toBeVisible();
	await page.getByLabel(/status/i).selectOption('all');
	await expect(position).toHaveText(/^\d+ (von|of) \d+$/);

	// the codename finds the application, and picking it brings it back to the deck. Search the
	// whole codename: a prefix is shared by others ("Particularly Tired …" and "Particularly
	// Dignified …"), and Enter picks whichever of them comes first.
	const name = await heading.innerText();
	await page.getByRole('searchbox').first().fill(name.trim());
	const results = page.getByTestId('search-count');
	await expect(results).toBeVisible({ timeout: 15_000 });
	await page.getByRole('searchbox').first().press('Enter');
	await expect(heading).toHaveText(name);

	expect(errors, 'no uncaught browser errors').toEqual([]);
});

// A review is changed field by field: two people reviewing at once must not undo each other's
// fields, so a change leaves everything it does not name as it was.
test('a review change keeps the fields it does not name', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_ASSIGNMENT_ADMIN_ID));
	const review = async (fields: string) => {
		const res = await page.request.post('/api/graphql', {
			headers: { 'x-locale': 'en' },
			data: {
				query: `mutation ($d: ID!) {
					upsertAssignmentReview(delegationId: $d, ${fields}) {
						evaluation flagged disqualified required note
					}
				}`,
				variables: { d: E2E_COMMITTEE_ASSIGN_DELEGATION_ID }
			}
		});
		return (await res.json()) as {
			data?: { upsertAssignmentReview: Record<string, unknown> } | null;
			errors?: { message: string }[];
		};
	};

	// From a known review, whatever an earlier test left behind
	expect(
		(
			await review(
				'evaluation: 4, flagged: false, disqualified: false, required: false, note: null'
			)
		).data?.upsertAssignmentReview
	).toMatchObject({ evaluation: 4, required: false });
	expect((await review('note: "e2e partial"')).data?.upsertAssignmentReview).toMatchObject({
		evaluation: 4,
		note: 'e2e partial'
	});
	expect((await review('required: true')).data?.upsertAssignmentReview).toMatchObject({
		evaluation: 4,
		required: true,
		note: 'e2e partial'
	});

	// Excluding it alone would leave it both required and excluded, which the stored row refuses.
	const refused = await review('disqualified: true');
	expect(refused.errors?.[0]?.message).toMatch(/excluded|ausgeschlossen/i);
	expect((await review('note: "kept"')).data?.upsertAssignmentReview).toMatchObject({
		disqualified: false,
		required: true
	});

	// Undo, so the shared seed stays as it was.
	expect(
		(await review('evaluation: null, note: null, required: false')).data?.upsertAssignmentReview
	).toMatchObject({ evaluation: null, note: null, required: false, disqualified: false });
});
