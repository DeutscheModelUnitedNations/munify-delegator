import type { Browser } from '@playwright/test';
import pg from 'pg';
import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { reviewedPapersFixture as fixture } from '../seed/reviewedPapers';
import { codeOf } from '../support/errors';

// Hearing of changes on papers one reviewed (`reviewedPaperNotices.ts`,
// `#api/handlers/reviewedPaperSetting/`): one choice per person, on by default with mail and
// summary, switched by "all off" too; `createPaperReview` answers the hint once per person, and the
// paper hub shows it after the first review only. Uses e2e/seed/reviewedPapers.ts.
test.describe.configure({ mode: 'serial', timeout: 90_000 });

async function sql(statement: string, values: unknown[] = []) {
	const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
	await client.connect();
	try {
		await client.query(statement, values);
	} finally {
		await client.end();
	}
}

// A retry starts where the seed left off: no setting (so no hint shown yet) and no reviews.
test.beforeAll(async () => {
	await sql('DELETE FROM reviewed_paper_setting WHERE user_id = ANY($1)', [
		Object.values(fixture.people)
	]);
	await sql(
		`DELETE FROM paper_review WHERE paper_version_id IN
			(SELECT id FROM paper_version WHERE paper_id = ANY($1))`,
		[Object.values(fixture.papers)]
	);
	await sql("UPDATE paper SET status = 'SUBMITTED' WHERE id = ANY($1)", [
		Object.values(fixture.papers)
	]);
	await sql("UPDATE paper_version SET status = 'SUBMITTED' WHERE paper_id = ANY($1)", [
		Object.values(fixture.papers)
	]);
});

type GraphQLResult<T = Record<string, unknown>> = {
	data?: T | null;
	errors?: { message: string; extensions?: object }[];
};

async function gql<T = Record<string, unknown>>(
	page: Page,
	query: string,
	variables: Record<string, unknown> = {}
) {
	const res = await page.request.post('/api/graphql', {
		headers: { 'x-locale': 'en' },
		data: { query, variables }
	});
	return (await res.json()) as GraphQLResult<T>;
}

async function signedIn(browser: Browser, id: string) {
	const page = await (await browser.newContext()).newPage();
	await loginAs(page, fixedTestUser(id));
	return page;
}

type Setting = {
	myReviewedPaperSetting: {
		email: boolean;
		slack: boolean;
		digest: boolean;
		webhookId: string | null;
		applies: boolean;
	};
};
const SETTING = `{ myReviewedPaperSetting { email slack digest webhookId applies } }`;
const UPDATE = `mutation ($email: Boolean, $slack: Boolean, $digest: Boolean, $webhookId: ID) {
	updateReviewedPaperSetting(email: $email, slack: $slack, digest: $digest, webhookId: $webhookId)
}`;
const ALL = `mutation ($enabled: Boolean!) { setAllNotificationPreferences(enabled: $enabled) }`;
const REVIEW = `mutation ($paperId: ID!, $comments: JSON!) {
	createPaperReview(paperId: $paperId, comments: $comments, newStatus: CHANGES_REQUESTED) {
		showReviewedPapersHint
	}
}`;
const COMMENTS = {
	type: 'doc',
	content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Bitte Quellen ergänzen.' }] }]
};

test('a reviewer starts with mail and summary, and changes it for herself', async ({ browser }) => {
	const page = await signedIn(browser, fixture.people.apiReviewer);
	const before = await gql<Setting>(page, SETTING);
	expect(before.errors, JSON.stringify(before)).toBeUndefined();
	expect(before.data?.myReviewedPaperSetting).toEqual({
		email: true,
		slack: false,
		digest: true,
		webhookId: null,
		applies: true
	});

	expect((await gql(page, UPDATE, { slack: true })).errors).toBeUndefined();
	// only what was given changes
	expect((await gql<Setting>(page, SETTING)).data?.myReviewedPaperSetting).toMatchObject({
		email: true,
		slack: true,
		digest: true
	});

	// a webhook that is not hers is refused
	expect(codeOf(await gql(page, UPDATE, { webhookId: 'e2e-no-such-webhook' }))).toBe('NOT_FOUND');

	// "all off" without a conference switches it too, "all on" back
	expect((await gql(page, ALL, { enabled: false })).errors).toBeUndefined();
	expect((await gql<Setting>(page, SETTING)).data?.myReviewedPaperSetting).toMatchObject({
		email: false,
		slack: false,
		digest: false
	});
	expect((await gql(page, ALL, { enabled: true })).errors).toBeUndefined();
	expect((await gql<Setting>(page, SETTING)).data?.myReviewedPaperSetting).toMatchObject({
		email: true,
		slack: true,
		digest: true
	});
});

test('the setting does not apply to a role that may not review papers', async ({ browser }) => {
	const page = await signedIn(browser, fixture.people.member);
	const result = await gql<Setting>(page, SETTING);
	expect(result.errors, JSON.stringify(result)).toBeUndefined();
	expect(result.data?.myReviewedPaperSetting.applies).toBe(false);
});

test('the hint is answered after the first review only', async ({ browser }) => {
	const page = await signedIn(browser, fixture.people.apiReviewer);
	type Sent = { createPaperReview: { showReviewedPapersHint: boolean } };
	const first = await gql<Sent>(page, REVIEW, {
		paperId: fixture.papers.apiFirst,
		comments: COMMENTS
	});
	expect(first.errors, JSON.stringify(first)).toBeUndefined();
	expect(first.data?.createPaperReview.showReviewedPapersHint).toBe(true);

	const second = await gql<Sent>(page, REVIEW, {
		paperId: fixture.papers.apiSecond,
		comments: COMMENTS
	});
	expect(second.errors, JSON.stringify(second)).toBeUndefined();
	expect(second.data?.createPaperReview.showReviewedPapersHint).toBe(false);
});

async function sendReviewInPaperHub(page: Page, paperId: string) {
	await page.goto(`/dashboard/${fixture.conferenceId}/paperhub/${paperId}#review`);
	const review = page.locator('#review');
	const editor = review.locator('.ProseMirror');
	await editor.click({ timeout: 30_000 });
	await page.keyboard.type('Bitte die Quellen ergänzen.');
	await review.getByRole('button', { name: /bewertung abgeben|submit review/i }).click();
	await page
		.locator('.modal-action')
		.getByRole('button', { name: /bewertung abgeben|submit review/i })
		.click();
	await expect(page.getByTestId('review-sent-notice')).toBeVisible({ timeout: 15_000 });
	// the confirmation may still fade out (inert) while it opens
	const popup = page.locator('[role="dialog"]:not([inert])');
	if (await popup.isVisible()) {
		await page.keyboard.press('Escape');
		await expect(popup).toBeHidden();
	}
}

test('the paper hub shows the hint once, linking the settings', async ({ page }) => {
	// not straight to /my-account: the sign-in takes that for the profile it has to complete
	await loginAs(page, fixedTestUser(fixture.people.uiReviewer), {
		startUrl: `/dashboard/${fixture.conferenceId}/paperhub`
	});
	await page.goto('/my-account/notifications');
	const section = page.getByTestId('reviewed-papers-section');
	await expect(section).toBeVisible({ timeout: 30_000 });
	await expect(section.locator('[data-channel="email"]')).toBeChecked();
	await expect(section.locator('[data-channel="slack"]')).not.toBeChecked();
	await expect(section.locator('[data-channel="digest"]')).toBeChecked();

	await sendReviewInPaperHub(page, fixture.papers.uiFirst);
	const hint = page.getByTestId('reviewed-papers-hint');
	await expect(hint).toBeVisible();
	await expect(hint.getByRole('link')).toHaveAttribute('href', /\/my-account\/notifications$/);

	await sendReviewInPaperHub(page, fixture.papers.uiSecond);
	await expect(page.getByTestId('reviewed-papers-hint')).toHaveCount(0);
});
