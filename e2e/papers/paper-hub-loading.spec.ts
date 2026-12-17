import type { Page, Route } from '@playwright/test';
import { test, expect } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { paperHubLoadingFixture as fixture } from '../seed/paperHubLoading';

// The team view's other tabs (flags, ranks, statistics) draw placeholders in the shape of what
// they load, not a spinner, and replace them with their content once the data is there; the review
// timeline loads on its own, below statistics that do not wait for it, and offers a retry when it
// fails. Reads only (e2e/seed/paperHubLoading.ts: one reviewed paper).

const C = fixture.conferenceId;

/** Matches the GraphQL requests (GET or POST) whose text contains `marker`. */
async function routeRequests(page: Page, marker: string, handle: (route: Route) => Promise<void>) {
	await page.route('**/api/graphql**', async (route) => {
		const request = route.request();
		const operation = decodeURIComponent(request.url()) + (request.postData() ?? '');
		if (!operation.includes(marker)) return route.fallback();
		await handle(route);
	});
}

/** Holds back the GraphQL requests whose text contains `marker` until `release` is called. */
async function holdRequests(page: Page, marker: string) {
	let release: () => void = () => {};
	const released = new Promise<void>((resolve) => (release = resolve));
	await routeRequests(page, marker, async (route) => {
		await released;
		await route.fallback();
	});
	return release;
}

async function openTeamView(page: Page) {
	await loginAs(page, fixedTestUser(fixture.people.reviewer), {
		startUrl: `/dashboard/${C}/paperhub`
	});
	await expect(page.locator('[data-tour="paperhub.view.team"]')).toBeVisible();
}

const sectionTab = (page: Page, name: RegExp) =>
	page.locator('[data-tour="paperhub.team.sections"]').getByRole('tab', { name });

// only the review timeline asks for the statuses reviews changed
const TIMELINE_MARKER = 'statusBefore';
const timelineHeading = (page: Page) =>
	page.getByRole('heading', { name: /Paper-Verlauf nach Gremium|Papers over time by committee/ });
const detailedStats = (page: Page) =>
	page.getByRole('heading', { name: /Detaillierte Paper-Statistiken|Detailed Paper Statistics/ });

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
	// the collection, or the note that there is none yet, never an error
	await expect(
		card.getByText(/Vollständige Flaggen|Completed Flags|Noch keine Flaggen|No flags/).first()
	).toBeVisible();
	await expect(card.locator('.alert-error')).toHaveCount(0);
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
	// the reviewer's own row, marked as theirs
	await expect(page.locator('.badge').getByText(/^(Du|You)$/)).toBeVisible();
});

test('the statistics show while the review timeline still loads', async ({ page }) => {
	await openTeamView(page);
	const release = await holdRequests(page, TIMELINE_MARKER);
	await sectionTab(page, /Detaillierte Paper-Statistiken|Detailed Paper Statistics/).click();

	const placeholder = page.getByTestId('paper-timeline-placeholder');
	await expect(placeholder).toBeVisible();
	// the detailed statistics do not wait for it
	await expect(detailedStats(page)).toBeVisible();
	await expect(timelineHeading(page)).toHaveCount(0);

	release();
	await expect(timelineHeading(page)).toBeVisible();
	await expect(placeholder).toHaveCount(0);
});

test('a failed review timeline offers a retry, the statistics stay', async ({ page }) => {
	await openTeamView(page);
	let fail = true;
	await routeRequests(page, TIMELINE_MARKER, async (route) => {
		if (fail) return route.fulfill({ status: 500, body: 'unavailable' });
		await route.fallback();
	});
	await sectionTab(page, /Detaillierte Paper-Statistiken|Detailed Paper Statistics/).click();

	const retry = page.getByRole('alert').getByRole('button', { name: /Erneut versuchen|Try again/ });
	await expect(retry).toBeVisible();
	await expect(detailedStats(page)).toBeVisible();
	await expect(timelineHeading(page)).toHaveCount(0);

	fail = false;
	await retry.click();
	await expect(timelineHeading(page)).toBeVisible();
	await expect(retry).toHaveCount(0);
});
