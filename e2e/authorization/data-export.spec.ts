import { strFromU8, unzipSync } from 'fflate';
import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs, waitForHydration } from '../support/auth';
import {
	E2E_ASSIGNMENT_ADMIN_ID,
	E2E_CONFERENCE_ID,
	E2E_MGMT_ADMIN_ID,
	E2E_MGMT_TARGET_USER_ID
} from '../seed/seed';
import { DATA_EXPORT } from '../seed/dataExport';

// A data export under GDPR Art. 15 holds everything about a person across all conferences, so
// only a system admin makes and downloads one. Its archive holds the person's rows, care note
// included, and names nobody else: the other account of a possible duplicate and the team member
// who decided it appear as pseudonyms.

test.describe.configure({ mode: 'serial' });

type GraphQLResult = {
	data?: Record<string, unknown> | null;
	errors?: { message: string; extensions?: { code?: string } }[];
};

async function gql(page: Page, query: string, variables: Record<string, unknown> = {}) {
	const res = await page.request.post('/api/graphql', {
		headers: { 'x-locale': 'en' },
		data: { query, variables }
	});
	return (await res.json()) as GraphQLResult;
}

const exportsOf = (page: Page) =>
	gql(page, 'query ($u: ID!) { personalDataExports(userId: $u) { id status } }', {
		u: DATA_EXPORT.subjectId
	});

const admin = fixedTestUser(E2E_ASSIGNMENT_ADMIN_ID, { roles: ['admin'] });

test('participant care may neither make nor see a data export', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_MGMT_ADMIN_ID));

	const listed = await exportsOf(page);
	expect(listed.errors?.[0]?.extensions?.code).toBe('FORBIDDEN');

	const requested = await gql(
		page,
		'mutation ($u: ID!) { requestPersonalDataExport(userId: $u, locale: "en") }',
		{ u: DATA_EXPORT.subjectId }
	);
	expect(requested.errors?.[0]?.extensions?.code).toBe('FORBIDDEN');
});

test('a system admin exports a person’s data, other people pseudonymised', async ({ page }) => {
	test.setTimeout(120_000);
	await loginAs(page, admin);

	const requested = await gql(
		page,
		'mutation ($u: ID!) { requestPersonalDataExport(userId: $u, locale: "en") }',
		{ u: DATA_EXPORT.subjectId }
	);
	expect(requested.errors, JSON.stringify(requested)).toBeUndefined();
	const exportId = requested.data?.requestPersonalDataExport;
	expect(typeof exportId).toBe('string');

	// a second one while it is being built is refused
	const again = await gql(
		page,
		'mutation ($u: ID!) { requestPersonalDataExport(userId: $u, locale: "en") }',
		{ u: DATA_EXPORT.subjectId }
	);
	const code = again.errors?.[0]?.extensions?.code;
	// unless the first one was quick enough to be done already
	if (code) expect(code).toBe('CONFLICT');

	await expect
		.poll(
			async () => {
				const listed = await exportsOf(page);
				const rows = listed.data?.personalDataExports;
				return Array.isArray(rows) ? rows.find((row) => row.id === exportId)?.status : undefined;
			},
			{ timeout: 90_000 }
		)
		.toBe('READY');

	const download = await gql(
		page,
		'mutation ($id: ID!) { personalDataExportDownloadUrl(id: $id) }',
		{
			id: exportId
		}
	);
	expect(download.errors, JSON.stringify(download)).toBeUndefined();
	const url = download.data?.personalDataExportDownloadUrl;
	expect(typeof url).toBe('string');

	const archive = await page.request.get(String(url));
	expect(archive.ok()).toBe(true);
	const entries = unzipSync(new Uint8Array(await archive.body()));
	expect(Object.keys(entries)).toEqual(expect.arrayContaining(['data.json', 'Data-export.pdf']));

	const json = strFromU8(entries['data.json']);
	const data = JSON.parse(json);
	expect(data.subjectUserId).toBe(DATA_EXPORT.subjectId);
	expect(data.database.user[0]).toMatchObject({
		id: DATA_EXPORT.subjectId,
		globalNotes: DATA_EXPORT.careNote
	});
	expect(data.database.conferenceParticipant[0].conferenceId).toBe(E2E_CONFERENCE_ID);
	// Duplicate matching also pairs the subject with e2e users signing in with the same profile
	// data, so the seeded pair is found by its id, not its place.
	const seededPair = data.database.possibleDuplicate.find(
		(pair: { id: string }) => pair.id === DATA_EXPORT.duplicateId
	);
	expect(seededPair).toMatchObject({
		userId: expect.stringMatching(/^Person \d+$/),
		candidateId: DATA_EXPORT.subjectId,
		decidedById: expect.stringMatching(/^Team \d+$/)
	});
	expect(json).not.toContain(DATA_EXPORT.otherId);
	expect(json).not.toContain(E2E_MGMT_ADMIN_ID);
	expect(data.identityProvider).toHaveProperty('available');
});

test('the person card offers the export to a system admin and lists the exports', async ({
	page
}) => {
	await loginAs(page, admin);
	await page.goto(`/dashboard/${E2E_CONFERENCE_ID}/team/user/${DATA_EXPORT.subjectId}`);
	await waitForHydration(page);

	await page.locator('summary[aria-label="Weitere Aktionen"]').first().click();
	await page.getByRole('button', { name: 'Datenauskunft (DSGVO)' }).click();

	const dialog = page.getByRole('dialog', { name: 'Datenauskunft nach Art. 15 DSGVO' });
	await expect(dialog).toBeVisible();
	await expect(dialog.getByTestId('data-export-list')).toContainText('Fertig');
	await expect(dialog.getByRole('button', { name: 'Herunterladen' }).first()).toBeVisible();
	await expect(dialog.getByRole('button', { name: 'Auskunft erstellen' })).toBeEnabled();
});

test('the person card offers no export to the team', async ({ page }) => {
	test.setTimeout(60_000);
	// a participant participant care looks after (the export subject has no registration, so only
	// an admin opens their card); this test only reads
	await loginAs(page, fixedTestUser(E2E_MGMT_ADMIN_ID));
	await page.goto(`/dashboard/${E2E_CONFERENCE_ID}/team/user/${E2E_MGMT_TARGET_USER_ID}`);
	await waitForHydration(page);

	const menu = page.locator('summary[aria-label="Weitere Aktionen"]').first();
	await expect(menu).toBeVisible({ timeout: 30_000 });
	await menu.click();
	await expect(page.getByRole('button', { name: 'User-ID kopieren' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Datenauskunft (DSGVO)' })).toHaveCount(0);
});
