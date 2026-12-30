import pg from 'pg';
import { test, expect } from '../support/test';
import { fixedTestUser, loginAs, waitForHydration } from '../support/auth';
import { reviewFeedbackFixture as fixture } from '../seed/reviewFeedback';
import { codeOf } from '../support/errors';

// The author rates the review of their paper in one click, adds a reason, and the rating is final;
// it is stored with the reviewer but no paper, review or author. Project management reads the
// statistics, which hold back what a single rating would give away and name no reviewer.
// Switched off, the question is not asked. One flow, in order: each step needs the last.

const C = fixture.conferenceId;
const paperUrl = `/dashboard/${C}/paperhub/${fixture.paperId}`;
const statsUrl = `/dashboard/${C}/team/stats/papers`;

async function sql<Row extends Record<string, unknown>>(statement: string, values: unknown[] = []) {
	const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
	await client.connect();
	try {
		return (await client.query<Row>(statement, values)).rows;
	} finally {
		await client.end();
	}
}

test.describe.configure({ mode: 'serial' });

test.describe('review helpfulness survey', () => {
	// a retry runs the whole flow again: start it from no ratings every time
	test.beforeAll(async () => {
		await sql('DELETE FROM review_feedback WHERE conference_id = $1', [C]);
		await sql('DELETE FROM review_feedback_receipt WHERE paper_review_id = ANY($1)', [
			[fixture.reviewId, fixture.unratedReviewId]
		]);
		await sql('UPDATE conference SET review_feedback_survey = true WHERE id = $1', [C]);
	});

	test('before any rating the statistics say so', async ({ page }) => {
		await loginAs(page, fixedTestUser(fixture.people.manager), { startUrl: statsUrl });
		const stats = page.getByTestId('review-feedback-stats');
		await expect(stats).toBeVisible({ timeout: 30_000 });
		await expect(stats.getByText(/noch keine bewertungen|no ratings yet/i)).toBeVisible();
	});

	test('a rating refused by the server keeps the question open', async ({ page }) => {
		await loginAs(page, fixedTestUser(fixture.people.author), {
			startUrl: `/dashboard/${C}/paperhub/${fixture.unratedPaperId}`
		});
		const survey = page.getByTestId('review-helpfulness-survey');
		await expect(survey).toBeVisible({ timeout: 30_000 });
		// Switched off only while the server answers the click: the page is live, and a switch read by
		// its subscription (which may still be starting) would take the question away before the click.
		await page.route('**/api/graphql', async (route) => {
			if (!route.request().postData()?.includes('rateReview')) return route.fallback();
			await sql('UPDATE conference SET review_feedback_survey = false WHERE id = $1', [C]);
			const response = await route
				.fetch()
				.finally(() =>
					sql('UPDATE conference SET review_feedback_survey = true WHERE id = $1', [C])
				);
			await route.fulfill({ response });
		});
		await survey.getByRole('button', { name: /^3 (von|of) 5/ }).click();
		await expect(
			page.getByText(/fragt nicht nach bewertungen|does not ask for ratings/i)
		).toBeVisible();
		await expect(survey).toBeVisible();
		await expect(page.getByTestId('review-helpfulness-tags')).toBeHidden();
		const rows = await sql('SELECT 1 FROM review_feedback WHERE conference_id = $1', [C]);
		expect(rows).toHaveLength(0);
	});

	test('the author rates the review and names a reason', async ({ page }) => {
		await loginAs(page, fixedTestUser(fixture.people.author), { startUrl: paperUrl });

		const survey = page.getByTestId('review-helpfulness-survey');
		await expect(survey).toBeVisible({ timeout: 30_000 });
		await survey.getByRole('button', { name: /^4 (von|of) 5/ }).click();

		const tags = page.getByTestId('review-helpfulness-tags');
		await expect(tags).toBeVisible();
		await expect(survey).toBeHidden();
		const send = tags.getByRole('button', { name: /^(senden|send)$/i });
		await expect(send).toBeDisabled();
		const clear = tags.getByRole('button', { name: /klar formuliert|clear/i });
		await clear.click();
		await expect(clear).toHaveAttribute('aria-pressed', 'true');
		await send.click();
		await expect(page.getByTestId('review-helpfulness-rated')).toBeVisible();

		await expect
			.poll(async () =>
				sql<{ rating: number; tags: string[]; reviewer: string }>(
					`SELECT rating, tags::text[] AS tags, reviewer_id AS reviewer FROM review_feedback
					 WHERE conference_id = $1`,
					[C]
				)
			)
			.toEqual([{ rating: 4, tags: ['CLEAR'], reviewer: fixture.people.reviewer }]);
		const receipts = await sql('SELECT 1 FROM review_feedback_receipt WHERE paper_review_id = $1', [
			fixture.reviewId
		]);
		expect(receipts).toHaveLength(1);
	});

	test('after a reload the rating is final and not shown back', async ({ page }) => {
		await loginAs(page, fixedTestUser(fixture.people.author), { startUrl: paperUrl });
		const rated = page.getByTestId('review-helpfulness-rated');
		await expect(rated).toBeVisible({ timeout: 30_000 });
		await expect(rated).not.toContainText('4');
		await expect(page.getByTestId('review-helpfulness-survey')).toBeHidden();
	});

	test('a rating id alone does not let the author tag a rating about someone else', async ({
		page
	}) => {
		// a rating about another reviewer, untagged: its id could reach someone through an export
		const [foreign] = await sql<{ id: string }>(
			`INSERT INTO review_feedback (id, conference_id, reviewer_id, rating, review_outcome, paper_type, week)
			 VALUES ('e2e00000rfbforeignrating1', $1, $2, 2, 'ACCEPTED', 'POSITION_PAPER', date_trunc('week', now()))
			 RETURNING id`,
			[C, fixture.people.manager]
		);
		try {
			await loginAs(page, fixedTestUser(fixture.people.author), { startUrl: paperUrl });
			const res = await page.request.post('/api/graphql', {
				data: {
					query: `mutation ($r: ID!, $f: ID!) {
						addReviewFeedbackTags(reviewId: $r, feedbackId: $f, tags: [CLEAR])
					}`,
					variables: { r: fixture.reviewId, f: foreign.id }
				}
			});
			const json: { errors?: { extensions?: object }[] } = await res.json();
			expect(codeOf(json), JSON.stringify(json)).toBe('CONFLICT');
			const [row] = await sql<{ tags: string[] }>(
				'SELECT tags::text[] AS tags FROM review_feedback WHERE id = $1',
				[foreign.id]
			);
			expect(row.tags).toEqual([]);
		} finally {
			await sql('DELETE FROM review_feedback WHERE id = $1', [foreign.id]);
		}
	});

	test('the statistics hold back a single rating and name no reviewer', async ({ page }) => {
		await loginAs(page, fixedTestUser(fixture.people.manager), { startUrl: statsUrl });
		const stats = page.getByTestId('review-feedback-stats');
		await expect(stats).toBeVisible({ timeout: 30_000 });
		await expect(stats.getByText(/unter 3|under 3/).first()).toBeVisible();
		// the card explains what is missing; the figures between reviewers stay out
		const spread = page.getByTestId('review-feedback-spread');
		await expect(spread.getByTestId('review-feedback-spread-pending')).toBeVisible();
		await expect(spread.locator('.stat')).toHaveCount(0);
		await expect(stats).not.toContainText(fixture.people.reviewer);
	});

	test('the reviewer cannot rate their own review', async ({ page }) => {
		await loginAs(page, fixedTestUser(fixture.people.reviewer), { startUrl: paperUrl });
		await expect(page.getByText('Klar begründet, gut gemacht.')).toBeVisible({ timeout: 30_000 });
		await expect(page.getByTestId('review-helpfulness-survey')).toBeHidden();
	});

	test('switched off in the settings, a review is not asked about', async ({ page, browser }) => {
		try {
			await loginAs(page, fixedTestUser(fixture.people.manager), {
				startUrl: `/dashboard/${C}/team/configuration?tab=status`
			});
			await waitForHydration(page);
			const toggle = page.locator('input[name="reviewFeedbackSurvey"]');
			await expect(toggle).toBeChecked({ timeout: 15_000 });
			await toggle.uncheck({ force: true });
			await page
				.getByRole('button', { name: /einstellungen speichern|save settings/i })
				.last()
				.click();
			const confirmModal = page.locator('.modal-open, dialog[open]').first();
			await confirmModal.getByRole('button', { name: /^(speichern|save)$/i }).click();
			await expect
				.poll(async () => {
					const [row] = await sql<{ on: boolean }>(
						'SELECT review_feedback_survey AS on FROM conference WHERE id = $1',
						[C]
					);
					return row?.on;
				})
				.toBe(false);

			const author = await browser.newPage();
			try {
				await loginAs(author, fixedTestUser(fixture.people.author), {
					startUrl: `/dashboard/${C}/paperhub/${fixture.unratedPaperId}`
				});
				await expect(author.getByText('Klar begründet, gut gemacht.')).toBeVisible({
					timeout: 30_000
				});
				await expect(author.getByTestId('review-helpfulness-survey')).toBeHidden();
				await expect(author.getByTestId('review-helpfulness-rated')).toBeHidden();
			} finally {
				await author.close();
			}
		} finally {
			await sql('UPDATE conference SET review_feedback_survey = true WHERE id = $1', [C]);
		}
	});
});
