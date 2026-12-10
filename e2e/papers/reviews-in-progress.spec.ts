import type { APIRequestContext } from '@playwright/test';
import pg from 'pg';
import { test, expect } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { callTool, mcpToken } from '../support/mcp';
import {
	E2E_DRAFTS_CONFERENCE_ID,
	E2E_DRAFTS_PAPER_IDS,
	E2E_DRAFTS_PEOPLE,
	firstVersionId
} from '../seed/reviewDrafts';

// Reviews in progress: once a reviewer has a draft of a paper, every other reviewer sees who is
// working on it and since when (to the hour), in the paper hub, on the paper and over MCP, and is
// asked before writing a draft of their own. Nothing tells whether the draft was written by its
// reviewer or an AI assistant.

const C = E2E_DRAFTS_CONFERENCE_ID;

async function sql<Row extends Record<string, unknown>>(statement: string, values: unknown[] = []) {
	const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
	await client.connect();
	try {
		return (await client.query<Row>(statement, values)).rows;
	} finally {
		await client.end();
	}
}

/** The paper as the seed leaves it: one submitted version, no review, no draft. */
async function resetPaper(paperId: string) {
	await sql('DELETE FROM paper_review_draft WHERE paper_id = $1', [paperId]);
	await sql('DELETE FROM paper_version WHERE paper_id = $1 AND id <> $2', [
		paperId,
		firstVersionId(paperId)
	]);
	await sql('DELETE FROM paper_review WHERE paper_version_id = $1', [firstVersionId(paperId)]);
	await sql("UPDATE paper SET status = 'SUBMITTED' WHERE id = $1", [paperId]);
}

/** The reviewer's name as the app writes it. */
async function reviewerName() {
	const [row] = await sql<{ given_name: string; family_name: string }>(
		'SELECT given_name, family_name FROM "user" WHERE id = $1',
		[E2E_DRAFTS_PEOPLE.reviewer]
	);
	return new RegExp(`${row?.given_name}\\s+${row?.family_name}`, 'i');
}

// Whole words only: seeded reviewer names ("King", "Kirsten") must not match.
const ASSISTANT_WORDS = /\b(KI|AI|MCP)\b|Assistent|assistant|robot/i;

const writeDraft = ({
	request,
	token,
	paperId,
	alongsideOtherDrafts
}: {
	request: APIRequestContext;
	token: string;
	paperId: string;
	alongsideOtherDrafts?: boolean;
}) =>
	callTool({
		request,
		token,
		name: 'upsertPaperReviewDraft',
		args: {
			conferenceId: C,
			paperId,
			content: 'Ein Entwurf.',
			statusAfter: 'ACCEPTED',
			...(alongsideOtherDrafts ? { alongsideOtherDrafts } : {})
		}
	});

test.describe('reviews in progress', () => {
	const tokens = { reviewer: '', otherReviewer: '' };

	test.beforeAll(async ({ playwright, baseURL }) => {
		const request = await playwright.request.newContext({ ignoreHTTPSErrors: true });
		for (const key of ['reviewer', 'otherReviewer'] as const) {
			tokens[key] = await mcpToken(request, E2E_DRAFTS_PEOPLE[key], new URL('/mcp', baseURL).href);
		}
		await request.dispose();
	});

	test('an assistant learns that somebody else works on a paper, by when only', async ({
		request
	}) => {
		const paperId = E2E_DRAFTS_PAPER_IDS.inProgress;
		await resetPaper(paperId);
		expect((await writeDraft({ request, token: tokens.reviewer, paperId })).isError).toBe(false);

		// paper_queue tells the other reviewer's assistant, naming nobody, times on the hour
		const queue = await callTool({
			request,
			token: tokens.otherReviewer,
			name: 'paper_queue',
			args: { conferenceId: C, limit: 50 }
		});
		const row = JSON.parse(queue.text).papers.find(
			(paper: { paperId: string }) => paper.paperId === paperId
		);
		expect(row.othersWorkingOnIt).toHaveLength(1);
		const [{ startedAt, lastChangedAt }] = row.othersWorkingOnIt;
		expect(startedAt).toMatch(/T\d\d:00:00\.000Z$/);
		expect(lastChangedAt).toMatch(/T\d\d:00:00\.000Z$/);
		expect(JSON.stringify(row.othersWorkingOnIt)).not.toMatch(/origin|lastEditedVia/);

		// asking for the reviewer's name answers it redacted
		const named = await callTool({
			request,
			token: tokens.otherReviewer,
			name: 'graphql_query',
			args: {
				conferenceId: C,
				query: `{ reviewDraftsInProgress(conferenceId: "${C}", paperId: "${paperId}") { reviewerGivenName reviewerFamilyName startedAt } }`
			}
		});
		expect(named.isError).toBe(false);
		expect(named.text).toContain('[redacted]');

		// a first draft of its own is refused until the user agreed, and then written
		const refused = await writeDraft({ request, token: tokens.otherReviewer, paperId });
		expect(refused.isError).toBe(true);
		expect(refused.text).toContain('alongsideOtherDrafts');
		expect(
			await sql('SELECT id FROM paper_review_draft WHERE paper_id = $1 AND reviewer_id = $2', [
				paperId,
				E2E_DRAFTS_PEOPLE.otherReviewer
			])
		).toEqual([]);
		const agreed = await writeDraft({
			request,
			token: tokens.otherReviewer,
			paperId,
			alongsideOtherDrafts: true
		});
		expect(agreed.isError).toBe(false);
		// with a draft of its own, writing it again needs no flag
		expect((await writeDraft({ request, token: tokens.otherReviewer, paperId })).isError).toBe(
			false
		);
	});

	test('the other reviewer sees who works on it and is asked before writing', async ({
		page,
		request
	}) => {
		const paperId = E2E_DRAFTS_PAPER_IDS.inProgress;
		await resetPaper(paperId);
		// written by an assistant: nothing on the page may say so
		expect((await writeDraft({ request, token: tokens.reviewer, paperId })).isError).toBe(false);
		const name = await reviewerName();

		await loginAs(page, fixedTestUser(E2E_DRAFTS_PEOPLE.otherReviewer), {
			startUrl: `/dashboard/${C}/paperhub/${paperId}#review`
		});
		const notice = page.getByTestId('reviews-in-progress');
		await expect(notice).toBeVisible({ timeout: 30_000 });
		await expect(notice).toContainText(name);
		await expect(notice).not.toContainText(ASSISTANT_WORDS);

		// the editor waits until the reviewer chooses to write anyway
		const review = page.locator('#review');
		await expect(review.locator('.ProseMirror')).toBeHidden();
		await page.getByTestId('review-start-anyway').click();
		await expect(review.locator('.ProseMirror')).toBeVisible();
		await expect(notice).toBeVisible();

		// sending asks once more, naming who still works on it
		await review.locator('.ProseMirror').click();
		await page.keyboard.type('Mein Review.');
		await review.getByRole('button', { name: /bewertung abgeben|submit review/i }).click();
		await expect(page.getByTestId('review-submit-others-working')).toContainText(name);
		await page.keyboard.press('Escape');
	});

	test('the paper hub marks a paper somebody else works on', async ({ page, request }) => {
		const paperId = E2E_DRAFTS_PAPER_IDS.inProgress;
		await resetPaper(paperId);
		expect((await writeDraft({ request, token: tokens.reviewer, paperId })).isError).toBe(false);

		await loginAs(page, fixedTestUser(E2E_DRAFTS_PEOPLE.otherReviewer), {
			startUrl: `/dashboard/${C}/paperhub`
		});
		// Other specs write drafts in this conference too: only this paper's row counts.
		const row = page.locator('tr', {
			has: page.locator(`a[href$="/paperhub/${paperId}"]`)
		});
		const marker = row.getByTestId('review-in-progress-marker');
		await expect(marker.first()).toBeAttached({ timeout: 30_000 });
		await expect(marker).toHaveCount(1);
		await expect(marker).toContainText(await reviewerName());
		await expect(marker).not.toContainText(ASSISTANT_WORDS);
	});

	test('a draft overtaken by somebody else’s review says so', async ({ page, request }) => {
		const paperId = E2E_DRAFTS_PAPER_IDS.overtaken;
		await resetPaper(paperId);
		expect((await writeDraft({ request, token: tokens.reviewer, paperId })).isError).toBe(false);
		await sql(
			"UPDATE paper_review_draft SET started_at = now() - interval '2 hours' WHERE paper_id = $1",
			[paperId]
		);
		// the other reviewer sends a review meanwhile
		await sql(
			`INSERT INTO paper_review (id, paper_version_id, reviewer_id, comments, status_before, status_after)
			 VALUES ($1, $2, $3, '{"type":"doc","content":[]}', 'SUBMITTED', 'ACCEPTED')`,
			[`${paperId}r`, firstVersionId(paperId), E2E_DRAFTS_PEOPLE.otherReviewer]
		);

		await loginAs(page, fixedTestUser(E2E_DRAFTS_PEOPLE.reviewer), {
			startUrl: `/dashboard/${C}/paperhub/${paperId}#review`
		});
		await expect(page.getByTestId('review-draft-overtaken')).toBeVisible({ timeout: 30_000 });
		// the reviewer's own draft stays
		expect(
			await sql('SELECT id FROM paper_review_draft WHERE paper_id = $1', [paperId])
		).toHaveLength(1);
	});
});
