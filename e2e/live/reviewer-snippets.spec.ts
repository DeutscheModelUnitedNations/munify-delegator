import type { Page } from '@playwright/test';
import { test, expect } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { E2E_SNIPPETS_CONFERENCE_ID, E2E_SNIPPETS_PEOPLE } from '../seed/reviewerSnippets';

/** Writes as another tab would: straight to the API, never through the page under test. */
async function graphql(page: Page, query: string) {
	const res = await page.request.post('/api/graphql', { data: { query } });
	return (await res.json()) as { data?: Record<string, unknown> };
}

// `myReviewerSnippets` once had no subscription: a saved snippet showed only after a reload, in
// the snippet list and in the review editor's snippet menu alike.
test('the snippet list shows snippets saved and deleted elsewhere', async ({ page }) => {
	test.setTimeout(90_000);
	await loginAs(page, fixedTestUser(E2E_SNIPPETS_PEOPLE.liveReviewer), {
		startUrl: `/dashboard/${E2E_SNIPPETS_CONFERENCE_ID}/paperhub/snippets`
	});
	const list = page.locator('[data-tour="paperhub.snippets.list"]');
	await expect(list.getByText('Noch keine Textbausteine')).toBeVisible({ timeout: 15_000 });

	const name = `Live ${Date.now()}`;
	const row = list.getByRole('row', { name: new RegExp(name) });
	let id = '';
	try {
		// A change made while the subscription computes its first result is lost, so repeat the
		// write until the page shows it; a repeated create answers CONFLICT and changes nothing.
		await expect(async () => {
			const created = await graphql(
				page,
				`mutation { createReviewerSnippet(name: "${name}", markdown: "Live gespeichert.") { id } }`
			);
			const snippet = created.data?.createReviewerSnippet;
			if (typeof snippet === 'object' && snippet && 'id' in snippet) id = String(snippet.id);
			await expect(row).toHaveCount(1, { timeout: 3_000 });
		}).toPass({ timeout: 30_000 });

		await graphql(page, `mutation { deleteReviewerSnippet(id: "${id}") }`);
		await expect(row).toHaveCount(0, { timeout: 15_000 });
		id = '';
	} finally {
		if (id) await graphql(page, `mutation { deleteReviewerSnippet(id: "${id}") }`);
	}
});
