import type { Page, Route } from '@playwright/test';
import { test, expect } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { E2E_PAPER_ORDER } from '../seed/paperHubOrder';

// The team view's other tabs (flags, ranks, statistics) draw placeholders in the shape of what
// they load, not a spinner, and replace them once the data is there. Reads only, so it borrows the
// paper order fixture.

const C = E2E_PAPER_ORDER.conference;

/** Holds back the GraphQL requests whose text contains `marker` until `release` is called. */
async function holdRequests(page: Page, marker: string) {
	let release: () => void = () => {};
	const released = new Promise<void>((resolve) => (release = resolve));
	await page.route('**/api/graphql**', async (route: Route) => {
		const request = route.request();
		const operation = decodeURIComponent(request.url()) + (request.postData() ?? '');
		if (!operation.includes(marker)) return route.fallback();
		await released;
		await route.fallback();
	});
	return release;
}

async function openTeamView(page: Page) {
	await loginAs(page, fixedTestUser(E2E_PAPER_ORDER.reviewer), {
		startUrl: `/dashboard/${C}/paperhub`
	});
	await expect(page.locator('[data-tour="paperhub.view.team"]')).toBeVisible();
}

const sectionTab = (page: Page, name: RegExp) =>
	page.locator('[data-tour="paperhub.team.sections"]').getByRole('tab', { name });

test('the flag collection shows its shape while it loads', async ({ page }) => {
	await openTeamView(page);
	const release = await holdRequests(page, 'flagCollection');
	await sectionTab(page, /Flaggensammlung|Flag Collection/).click();

	const card = page.locator('#flag-collection');
	await expect(card.getByTestId('flag-collection-placeholder')).toBeVisible();
	await expect(card.getByRole('status')).toHaveAttribute('aria-busy', 'true');
	await expect(card.locator('.animate-spin')).toHaveCount(0);

	release();
	await expect(card.getByTestId('flag-collection-placeholder')).toHaveCount(0);
	await expect(card.getByRole('status')).toHaveCount(0);
});

test('the reviewer leaderboard shows its rows while it loads', async ({ page }) => {
	await openTeamView(page);
	const release = await holdRequests(page, 'reviewerLeaderboard');
	await sectionTab(page, /Rangliste der Bewertenden|Reviewer Leaderboard/).click();

	const placeholder = page.getByTestId('reviewer-leaderboard-placeholder');
	await expect(placeholder).toBeVisible();
	await expect(page.locator('.animate-spin')).toHaveCount(0);

	release();
	await expect(placeholder).toHaveCount(0);
});

test('the statistics show while the review timeline still loads', async ({ page }) => {
	await openTeamView(page);
	// only the timeline asks for the statuses reviews changed
	const release = await holdRequests(page, 'statusBefore');
	await sectionTab(page, /Detaillierte Paper-Statistiken|Detailed Paper Statistics/).click();

	const placeholder = page.getByTestId('paper-timeline-placeholder');
	await expect(placeholder).toBeVisible();
	// the detailed statistics do not wait for it
	await expect(page.getByTestId('paper-stats-placeholder')).toHaveCount(0);

	release();
	await expect(placeholder).toHaveCount(0);
});
