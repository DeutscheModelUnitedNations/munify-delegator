import { test, expect } from '../support/test';
import { fixedTestUser, loginAs, waitForHydration } from '../support/auth';
import {
	E2E_SCHOOL_MERGE_CARE_ID,
	E2E_SCHOOL_MERGE_CONFERENCE_ID,
	HAND_MERGED_SCHOOLS,
	SUGGESTED_SCHOOLS
} from '../seed/schoolMerge';

// The schools page is where the team browses schools and merges duplicates: a suggested group
// with one click, or schools ticked in the table by hand.

const schoolsPage = `/dashboard/${E2E_SCHOOL_MERGE_CONFERENCE_ID}/team/schools`;

test('a suggested group of schools merges with one click', async ({ page }) => {
	const [kept, merged] = SUGGESTED_SCHOOLS;
	await loginAs(page, fixedTestUser(E2E_SCHOOL_MERGE_CARE_ID), { startUrl: schoolsPage });
	await waitForHydration(page);

	const card = page.locator('[data-tour="team.schools.suggestions"]');
	await expect(card.getByText(merged.name)).toBeVisible({ timeout: 20_000 });
	await card.getByLabel(new RegExp(kept.name)).check();
	await card.getByRole('button', { name: `Zu „${kept.name}“ zusammenführen` }).click();

	await page.locator('input[type="search"]').first().fill('Musterstadt');
	await expect(page.getByRole('row', { name: new RegExp(kept.name) })).toBeVisible();
	await expect(page.getByRole('row', { name: new RegExp(merged.name) })).toHaveCount(0);
});

test('schools ticked in the table merge under a new name', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_SCHOOL_MERGE_CARE_ID), { startUrl: schoolsPage });
	await waitForHydration(page);

	await page.locator('input[type="search"]').first().fill('Kombischule');
	for (const school of HAND_MERGED_SCHOOLS) {
		await page
			.getByRole('row', { name: new RegExp(school.name) })
			.getByRole('checkbox', { name: 'Zeile auswählen' })
			.check();
	}

	const merge = page.locator('form').filter({
		has: page.getByRole('button', { name: 'Ausgewählte zusammenführen' })
	});
	await merge.getByRole('textbox').fill('E2E Kombischule Vereint');
	await merge.getByRole('button', { name: 'Ausgewählte zusammenführen' }).click();

	await expect(page.getByRole('row', { name: /E2E Kombischule Vereint/ })).toBeVisible();
	for (const school of HAND_MERGED_SCHOOLS) {
		await expect(page.getByRole('row', { name: new RegExp(school.name) })).toHaveCount(0);
	}
	await expect(page.getByText(/^\d+ ausgewählt$/)).toHaveCount(0);
});
