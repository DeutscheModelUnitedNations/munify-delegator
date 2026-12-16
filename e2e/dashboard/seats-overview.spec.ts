import { test, expect } from '../support/test';
import { loginAs, makeTestUser } from '../support/auth';
import { E2E_CONFERENCE_ID } from '../seed/seed';
import { E2E_SEAT_OVERVIEW } from '../seed/seatOverview';

// The seat overview is part of the dashboard: it needs a login and keeps the app's navigation.
test('the seat overview renders inside the app for a signed-in user', async ({ page }) => {
	await loginAs(page, makeTestUser('seats-reader'), {
		startUrl: `/dashboard/${E2E_CONFERENCE_ID}/seats`
	});

	await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 15_000 });
	await expect(page.locator('header, nav').first()).toBeVisible();
});

test('the old public seat URL is gone', async ({ page }) => {
	const res = await page.goto(`/seats/${E2E_CONFERENCE_ID}`);
	expect(res?.status()).toBe(404);
});

test.describe('seat overview filters', () => {
	const url = `/dashboard/${E2E_SEAT_OVERVIEW.conference}/seats`;

	test('committees, the delegation size and the search narrow the nations', async ({ page }) => {
		await loginAs(page, makeTestUser('seats-filter'), { startUrl: url });

		const nations = page.locator('section[aria-labelledby="nations"]');
		const count = nations.locator('[aria-live="polite"]');
		const rowNames = nations.locator('tbody th[scope="row"]');

		// The committee cards list the agenda item and the seated nations.
		await expect(page.getByRole('heading', { name: 'Filter Alpha' })).toBeVisible({
			timeout: 15_000
		});
		await expect(page.getByText('Sauberes Wasser')).toBeVisible();

		await expect(count).toHaveText('4 von 4 Ländern');

		// One committee keeps its nations; a second keeps only those in both.
		await nations.getByRole('button', { name: /^FAL/ }).click();
		await expect(count).toHaveText('3 von 4 Ländern');
		await nations.getByRole('button', { name: /^FBE/ }).click();
		await expect(count).toHaveText('1 von 4 Ländern');
		await expect(rowNames).toHaveText(['Deutschland']);
		await expect(nations.getByRole('button', { name: /^FBE/ })).toHaveAttribute(
			'aria-pressed',
			'true'
		);

		// "All" lifts the committee filter; two delegates leave the nations with two seats.
		await nations.getByRole('button', { name: 'Alle', exact: true }).click();
		await nations.getByRole('button', { name: '2', exact: true }).click();
		await expect(count).toHaveText('1 von 4 Ländern');

		// A search that matches nothing says so; resetting brings every nation back.
		await nations.getByRole('button', { name: 'Egal', exact: true }).click();
		await nations.getByRole('searchbox', { name: 'Land suchen' }).fill('zzz');
		await expect(nations.getByText('Kein Land passt zu diesen Filtern')).toBeVisible();
		await nations.getByRole('button', { name: 'Filter zurücksetzen' }).click();
		await expect(count).toHaveText('4 von 4 Ländern');
	});
});
