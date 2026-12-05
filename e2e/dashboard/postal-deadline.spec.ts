import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { POSTAL_DEADLINE } from '../seed/postalDeadline';

// The documents deadline (the conference's postal deadline) is shown where the payment deadline
// is: on the documents page, in the participant's personal status and in the team's timeline. It
// only informs; nothing is locked once it passed (e2e/seed/postalDeadline.ts).

const { conferenceId } = POSTAL_DEADLINE;

/** Signs in and opens `path` with the browser's clock at `now`. */
async function open(
	page: Page,
	{ userId, path, now }: { userId: string; path: string; now: string }
) {
	await loginAs(page, fixedTestUser(userId));
	await page.clock.setSystemTime(new Date(now));
	await page.goto(path);
}

test('the participant sees the documents deadline in the status and on the documents page', async ({
	page
}) => {
	await open(page, {
		userId: POSTAL_DEADLINE.pollyId,
		path: `/dashboard/${conferenceId}`,
		now: POSTAL_DEADLINE.beforeDeadlines
	});

	// Personal status: the deadline under the documents, the payment deadline under the payment
	const step = (task: string, hint: string) =>
		page.locator('li').filter({ hasText: task }).filter({ hasText: hint });
	await expect(step('Anmeldeunterlagen', 'bis 8. Feb.')).toBeVisible({ timeout: 30_000 });
	await expect(step('Beitragszahlung', 'bis 1. Feb.')).toBeVisible();

	// The documents page: the deadline ahead, not yet passed
	await page.goto(`/dashboard/${conferenceId}/documents`);
	const deadline = page.getByTestId('postal-deadline');
	await expect(deadline).toContainText('Unterlagen bitte bei uns bis');
	await expect(deadline).toContainText('08.02.2027');
	await expect(deadline).not.toContainText('Frist überschritten');
});

test('once the documents deadline passed, the page says so and nothing is locked', async ({
	page
}) => {
	await open(page, {
		userId: POSTAL_DEADLINE.pollyId,
		path: `/dashboard/${conferenceId}/documents`,
		now: POSTAL_DEADLINE.afterPostalDeadline
	});

	const deadline = page.getByTestId('postal-deadline');
	await expect(deadline).toContainText('08.02.2027', { timeout: 30_000 });
	await expect(deadline).toContainText('Frist überschritten');
	await expect(page.getByText('noch nicht freigeschaltet')).toHaveCount(0);
});

test('the team timeline lists the postal deadline and leads to the postal registration', async ({
	page
}) => {
	await open(page, {
		userId: POSTAL_DEADLINE.managementId,
		path: `/dashboard/${conferenceId}`,
		now: POSTAL_DEADLINE.beforeDeadlines
	});

	const timeline = page.getByTestId('widget-timeline');
	const milestone = timeline
		.getByTestId('milestone')
		.filter({ hasText: 'Frist postalische Anmeldung' });
	await expect(milestone).toContainText('8.2.', { timeout: 30_000 });
	await expect(
		timeline.getByTestId('milestone').filter({ hasText: 'Zahlungsfrist' })
	).toBeVisible();
	await milestone.getByRole('link', { name: 'Frist postalische Anmeldung' }).click();
	await expect(page).toHaveURL(new RegExp(`/dashboard/${conferenceId}/team/postal-registration`));
});

test.describe('in a browser in another time zone', () => {
	// The postal deadline, 23:59 in Berlin on 8 February, is already the 9th in Tokyo
	test.use({ timezoneId: 'Asia/Tokyo' });

	test('the participant still reads the conference day of the deadline', async ({ page }) => {
		await open(page, {
			userId: POSTAL_DEADLINE.pollyId,
			path: `/dashboard/${conferenceId}`,
			now: POSTAL_DEADLINE.beforeDeadlines
		});
		const step = page.locator('li').filter({ hasText: 'Verbindliche Anmeldung' });
		await expect(step).toContainText('bis 8. Feb.', { timeout: 30_000 });

		await page.goto(`/dashboard/${conferenceId}/documents`);
		await expect(page.getByTestId('postal-deadline')).toContainText('08.02.2027');
	});
});
