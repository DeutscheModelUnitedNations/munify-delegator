import pg from 'pg';
import { test, expect } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { reviewedByMeFixture as fixture } from '../seed/reviewedByMe';

// "Papers you reviewed" on top of the paper hub's team view (`ReviewedByMeSection.svelte`,
// `myReviewedPapers`): a paper the delegation revised after the reviewer's review waits for a
// follow-up review until anybody reviews the new version; the other reviewed papers are collapsed
// below; a reviewer who reviewed nothing sees no section. Uses e2e/seed/reviewedByMe.ts.
test.describe.configure({ mode: 'serial' });

const C = fixture.conferenceId;
const { people, papers } = fixture;
const SECTION_URL = `/dashboard/${C}/paperhub?view=team#reviewed-by-me`;

async function sql(statement: string, values: unknown[] = []) {
	const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
	await client.connect();
	try {
		await client.query(statement, values);
	} finally {
		await client.end();
	}
}

const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

async function review({
	id,
	versionId,
	reviewerId,
	statusAfter,
	at
}: {
	id: string;
	versionId: string;
	reviewerId: string;
	statusAfter: 'CHANGES_REQUESTED' | 'ACCEPTED';
	at: Date;
}) {
	await sql(
		`INSERT INTO paper_review (id, paper_version_id, reviewer_id, comments, status_before, status_after, created_at)
		 VALUES ($1, $2, $3, '{"type":"doc","content":[]}', 'SUBMITTED', $4, $5)`,
		[id, versionId, reviewerId, statusAfter, at]
	);
}

async function revise({ paperId, at }: { paperId: string; at: Date }) {
	await sql(
		`INSERT INTO paper_version (id, version, content, paper_id, status, created_at)
		 VALUES ($1, 2, '{"type":"doc","content":[]}', $2, 'REVISED', $3)`,
		[`${paperId}v2`, paperId, at]
	);
}

// Every run starts from the same history: the seed's first versions, then what follows here.
test.beforeAll(async () => {
	const ids = Object.values(papers);
	await sql(
		'DELETE FROM paper_review WHERE paper_version_id IN (SELECT id FROM paper_version WHERE paper_id = ANY($1))',
		[ids]
	);
	await sql('DELETE FROM paper_version WHERE paper_id = ANY($1) AND version > 1', [ids]);
	// the first versions come before every review below (the seed writes them at its own time)
	await sql('UPDATE paper_version SET created_at = $2 WHERE paper_id = ANY($1)', [ids, daysAgo(5)]);

	for (const paperId of [papers.revised, papers.reviewedAgain]) {
		await review({
			id: `${paperId}r1`,
			versionId: `${paperId}v1`,
			reviewerId: people.reviewer,
			statusAfter: 'CHANGES_REQUESTED',
			at: daysAgo(4)
		});
		await revise({ paperId, at: daysAgo(3) });
	}
	await review({
		id: `${papers.reviewedAgain}r2`,
		versionId: `${papers.reviewedAgain}v2`,
		reviewerId: people.otherReviewer,
		statusAfter: 'ACCEPTED',
		at: daysAgo(2)
	});
	await review({
		id: `${papers.othersOnly}r1`,
		versionId: `${papers.othersOnly}v1`,
		reviewerId: people.otherReviewer,
		statusAfter: 'CHANGES_REQUESTED',
		at: daysAgo(4)
	});
});

test('a revised paper waits for the follow-up review, the others are collapsed below', async ({
	page
}) => {
	await loginAs(page, fixedTestUser(people.reviewer), { startUrl: SECTION_URL });
	const section = page.locator('#reviewed-by-me');
	await expect(section).toBeVisible({ timeout: 30_000 });

	const waiting = section.getByTestId('reviewed-by-me-waiting');
	await expect(waiting.getByTestId('reviewed-by-me-row')).toHaveCount(1);
	await expect(waiting).toContainText('ERB');
	await expect(waiting).toContainText(fixture.agendaItemTitle);

	// the rest is collapsed: the paper reviewed again since, never the one the reviewer did not review
	const others = section.getByTestId('reviewed-by-me-others');
	await expect(others).toBeHidden();
	await section.locator('summary').click();
	await expect(others.getByTestId('reviewed-by-me-row')).toHaveCount(1);
	await expect(section.getByTestId('reviewed-by-me-row')).toHaveCount(2);

	// a row opens its paper
	await waiting.getByRole('link').first().click();
	await expect(page).toHaveURL(new RegExp(`/paperhub/${papers.revised}`));
});

test('once anybody reviews the new version, the paper no longer waits', async ({ page }) => {
	await review({
		id: `${papers.revised}r2`,
		versionId: `${papers.revised}v2`,
		reviewerId: people.otherReviewer,
		statusAfter: 'ACCEPTED',
		at: daysAgo(1)
	});
	await loginAs(page, fixedTestUser(people.reviewer), { startUrl: SECTION_URL });
	const section = page.locator('#reviewed-by-me');
	await expect(section.getByTestId('reviewed-by-me-empty')).toBeVisible({ timeout: 30_000 });
	await expect(section.getByTestId('reviewed-by-me-waiting')).toHaveCount(0);
	await section.locator('summary').click();
	await expect(
		section.getByTestId('reviewed-by-me-others').getByTestId('reviewed-by-me-row')
	).toHaveCount(2);
});

test('a reviewer who reviewed nothing sees no section', async ({ page }) => {
	await loginAs(page, fixedTestUser(people.newReviewer), {
		startUrl: `/dashboard/${C}/paperhub?view=team`
	});
	await expect(page.locator('[data-tour="paperhub.view.team"]')).toBeVisible({ timeout: 30_000 });
	await expect(page.locator('#reviewed-by-me')).toHaveCount(0);
});
