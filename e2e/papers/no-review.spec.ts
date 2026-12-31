import pg from 'pg';
import { test, expect } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { gql } from '../support/paperScans';
import {
	E2E_NO_REVIEW_CONFERENCE_ID,
	E2E_NO_REVIEW_PAPER_IDS,
	E2E_NO_REVIEW_PEOPLE
} from '../seed/noReview';

// "No review": the reviewer returns a duplicate without feedback, naming the paper that counts.
// The author and their supervisor read why (only the author reads the reviewer's comment and who
// wrote it), other delegations no longer see the paper, and
// handing it in again makes it a new submission. One flow, in order: each step needs the last.

const C = E2E_NO_REVIEW_CONFERENCE_ID;
const papers = E2E_NO_REVIEW_PAPER_IDS;
const people = E2E_NO_REVIEW_PEOPLE;
const duplicateUrl = `/dashboard/${C}/paperhub/${papers.duplicate}`;
const COMMENT = 'Das ist dasselbe Papier noch einmal.';

async function sql<Row extends Record<string, unknown>>(statement: string, values: unknown[] = []) {
	const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
	await client.connect();
	try {
		return (await client.query<Row>(statement, values)).rows;
	} finally {
		await client.end();
	}
}

async function paperStatus(paperId: string) {
	const [row] = await sql<{ status: string }>('SELECT status FROM paper WHERE id = $1', [paperId]);
	return row?.status;
}

test.describe.configure({ mode: 'serial' });

test.describe('no review', () => {
	test('the reviewer returns a duplicate without feedback', async ({ page }) => {
		await loginAs(page, fixedTestUser(people.reviewer), { startUrl: duplicateUrl });

		const comments = page.locator('[contenteditable="true"]').first();
		await expect(comments).toBeVisible({ timeout: 30_000 });
		await comments.fill(COMMENT);

		await page.getByRole('radio', { name: /kein review|no review/i }).check({ force: true });
		const panel = page.getByTestId('no-review-panel');
		await expect(panel).toBeVisible();

		// Without a reason the review cannot be sent
		await page.getByRole('button', { name: /bewertung abgeben|submit review/i }).click();
		await expect(page.getByTestId('no-review-confirm')).toBeHidden();

		await page.getByTestId('no-review-reason').selectOption('DUPLICATE');
		await page.getByTestId('no-review-duplicate').selectOption(papers.original);

		await page.getByRole('button', { name: /bewertung abgeben|submit review/i }).click();
		await expect(page.getByTestId('no-review-confirm')).toBeVisible();
		await page
			.locator('.modal-action')
			.getByRole('button', { name: /bewertung abgeben|submit review/i })
			.click();
		await expect(
			page.getByText(/erfolgreich gespeichert|review was saved successfully/i)
		).toBeVisible({ timeout: 15_000 });

		await expect.poll(() => paperStatus(papers.duplicate)).toBe('NOT_REVIEWED');
		const [review] = await sql<{ reason: string; duplicate: string }>(
			`SELECT r.no_review_reason AS reason, r.duplicate_of_paper_id AS duplicate
			 FROM paper_review r JOIN paper_version v ON v.id = r.paper_version_id
			 WHERE v.paper_id = $1`,
			[papers.duplicate]
		);
		expect(review).toEqual({ reason: 'DUPLICATE', duplicate: papers.original });
	});

	test('the supervisor reads the reason, not the comment or who wrote it', async ({ page }) => {
		await loginAs(page, fixedTestUser(people.supervisor), { startUrl: duplicateUrl });
		await expect(page.getByTestId('no-review-notice')).toBeVisible({ timeout: 30_000 });
		await expect(page.getByTestId('no-review-notice-reason')).toContainText(
			/doppelt eingereicht|duplicate/i
		);
		await expect(page.getByTestId('history-no-review-reason')).toBeVisible();
		await expect(page.getByTestId('history-review-text')).toHaveCount(0);
		await expect(page.getByText(COMMENT)).toHaveCount(0);

		// Nor through the API: the reason, but no comment, reviewer or masked text
		const reviews = `query { paper(id: "${papers.duplicate}") { versions(limit: 50) { reviews(limit: 50) {
			noReviewReason reviewer { id } anonymousName maskedComments } } } }`;
		const read = await gql(page, reviews);
		const [review] = read.data.paper.versions.flatMap(
			(version: { reviews: unknown[] }) => version.reviews
		);
		expect(review).toEqual({
			noReviewReason: 'DUPLICATE',
			reviewer: null,
			anonymousName: null,
			maskedComments: '[redacted]'
		});
		const text = await gql(
			page,
			`query { paper(id: "${papers.duplicate}") { versions(limit: 50) { reviews(limit: 50) { comments } } } }`
		);
		expect(text.errors?.length ?? 0).toBeGreaterThan(0);
		expect(JSON.stringify(text)).not.toContain(COMMENT);
	});

	test('another delegation no longer reads the paper', async ({ page }) => {
		await loginAs(page, fixedTestUser(people.other), {
			startUrl: `/dashboard/${C}/paperhub/${papers.original}`
		});
		const response = await page.goto(duplicateUrl);
		expect(response?.status()).toBe(404);
	});

	test('the author reads why, finds the paper that counts and hands it in again', async ({
		page
	}) => {
		await loginAs(page, fixedTestUser(people.author), { startUrl: duplicateUrl });
		const notice = page.getByTestId('no-review-notice');
		await expect(notice).toBeVisible({ timeout: 30_000 });
		await expect(page.getByTestId('no-review-notice-reason')).toContainText(
			/doppelt eingereicht|duplicate/i
		);
		await expect(page.getByTestId('history-no-review-reason')).toBeVisible();
		await expect(page.getByTestId('history-review-text')).toContainText(COMMENT);
		await expect(page.getByTestId('no-review-duplicate-link')).toHaveAttribute(
			'href',
			new RegExp(`${papers.original}$`)
		);

		const editor = page.locator('[contenteditable="true"]').first();
		await editor.click();
		await editor.press('End');
		await editor.pressSequentially(' Jetzt mit neuem Absatz.');
		await page.getByRole('button', { name: /aktualisierung einreichen|resubmit paper/i }).click();

		// A new submission, not a revision
		await expect.poll(() => paperStatus(papers.duplicate)).toBe('SUBMITTED');
	});
});
