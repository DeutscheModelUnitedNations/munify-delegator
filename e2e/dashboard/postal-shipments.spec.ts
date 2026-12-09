import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { POSTAL_SHIPMENTS } from '../seed/postalShipments';
import pg from 'pg';

// Guardian sheets in the post: a minor says theirs went and waits for it to arrive; a supervisor
// follows their students on their own page, prints their sheets (which fixes the students' answers)
// and says which they sent together; participant care sees what is on its way and what may be lost.

const { conferenceId } = POSTAL_SHIPMENTS;
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function sql<Row extends Record<string, unknown>>(text: string, values: unknown[] = []) {
	const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
	await client.connect();
	try {
		return (await client.query<Row>(text, values)).rows;
	} finally {
		await client.end();
	}
}

/** The current guardian sheets of the conference, with whose they are. */
const currentSheets = () =>
	sql<{ id: string; user_id: string }>(
		`select s.id, p.user_id from guardian_sheet s
		 join conference_participant p on p.id = s.participant_id
		 where p.conference_id = $1 and s.superseded_at is null`,
		[conferenceId]
	);

const sheetOf = ({
	sheets,
	userId
}: {
	sheets: { id: string; user_id: string }[];
	userId: string;
}) => sheets.find((sheet) => sheet.user_id === userId)?.id ?? '';

test.describe.configure({ mode: 'serial' });

test('a minor says the guardian sheet is in the post, waits for it, and can take it back', async ({
	page
}) => {
	await loginAs(page, fixedTestUser(POSTAL_SHIPMENTS.piaId), {
		startUrl: `/dashboard/${conferenceId}/documents`
	});
	// first where the sheet goes; the address stays once she goes on
	const address = page.getByTestId('guardian-address');
	await expect(address.locator('address')).toBeVisible();
	await address.getByRole('button', { name: 'Weiter' }).click();
	await expect(page.getByRole('heading', { name: 'Wohin das Dokument geht' })).toBeVisible();
	await expect(page.locator('address').first()).toBeVisible();
	// she watched the guide before, so the sheet to download and print follows
	await expect(page.getByTestId('guardian-post')).toBeVisible();
	await button(page, 'Ich habe das Dokument abgeschickt').click();

	await expect(page.getByText('Post braucht meist ein paar Tage')).toBeVisible();
	await expect(page.getByText(/als abgeschickt angegeben/)).toBeVisible();

	await button(page, 'Doch nicht abgeschickt').click();
	await expect(button(page, 'Ich habe das Dokument abgeschickt')).toBeVisible();
	await expect(page.getByText('Post braucht meist ein paar Tage')).toHaveCount(0);
});

test('a supervisor follows their students and says whose sheets are in the post', async ({
	page
}) => {
	await loginAs(page, fixedTestUser(POSTAL_SHIPMENTS.samId), {
		startUrl: `/dashboard/${conferenceId}/student-documents`
	});
	const list = page.getByTestId('student-documents');
	const row = (name: string) => list.getByRole('row').filter({ hasText: name });

	// both signed, nobody printed their sheets yet; Sina's went a month ago and never came
	await expect(row('Sven Student')).toContainText('Bereit zum Drucken');
	await expect(row('Sina Student')).toContainText('Seit 30 Tagen unterwegs');
	await expect(row('Sven Student')).toContainText('Nicht abgeschickt');
	const report = page.getByRole('button', { name: /^Als abgeschickt angeben/ });
	await expect(report).toBeDisabled();

	await row('Sven Student').getByRole('checkbox').check();
	await expect(report).toHaveText(/\(1\)/);
	await report.click();
	await expect(row('Sven Student')).toContainText('Unterwegs seit');
	await expect(row('Sven Student')).toContainText('von dir angegeben');
});

test('a supervisor prints the sheets of the students they tick, which fixes their answers', async ({
	page
}) => {
	await loginAs(page, fixedTestUser(POSTAL_SHIPMENTS.samId), {
		startUrl: `/dashboard/${conferenceId}/student-documents`
	});
	const list = page.getByTestId('student-documents');
	const row = (name: string) => list.getByRole('row').filter({ hasText: name });
	await page.getByRole('checkbox', { name: 'Alle auswählen' }).check();

	await page.getByTestId('student-sheets-download').click();
	const dialog = page.getByRole('dialog', { name: 'Angaben festschreiben?' });
	await expect(dialog).toContainText('Schüler*innen');
	const download = page.waitForEvent('download');
	await dialog.getByRole('button', { name: 'Herunterladen' }).click();
	expect((await download).suggestedFilename()).toContain('(2)');

	await expect(row('Sven Student')).toContainText('Von dir heruntergeladen');
	await expect(row('Sina Student')).toContainText('Von dir heruntergeladen');
	// printed once, a second download asks nothing
	await page.getByTestId('student-sheets-download').click();
	await expect(dialog).toHaveCount(0);
});

test('a student whose supervisor printed the sheet cannot reset any more', async ({ page }) => {
	await loginAs(page, fixedTestUser(POSTAL_SHIPMENTS.svenId), {
		startUrl: `/dashboard/${conferenceId}/documents`
	});
	const result = await page.request.post('/api/graphql', {
		headers: { 'x-locale': 'en' },
		data: {
			query: `mutation ($c: ID!) { resetMyDocuments(conferenceId: $c) { id } }`,
			variables: { c: conferenceId }
		}
	});
	expect((await result.json()).errors?.[0]?.extensions?.code).toBe('CONFLICT');
});

test('a participant prints no sheet of somebody else', async ({ page }) => {
	const sven = sheetOf({ sheets: await currentSheets(), userId: POSTAL_SHIPMENTS.svenId });
	await loginAs(page, fixedTestUser(POSTAL_SHIPMENTS.piaId), {
		startUrl: `/dashboard/${conferenceId}/documents`
	});
	expect(
		(await page.request.get(`/dashboard/${conferenceId}/documents/guardian-sheet/${sven}`)).status()
	).toBe(404);
	expect(
		(
			await page.request.get(`/dashboard/${conferenceId}/documents/guardian-sheets?sheet=${sven}`)
		).status()
	).toBe(404);
});

test('a supervisor prints no sheet of somebody they do not supervise', async ({ page }) => {
	const sheets = await currentSheets();
	const sven = sheetOf({ sheets, userId: POSTAL_SHIPMENTS.svenId });
	const pia = sheetOf({ sheets, userId: POSTAL_SHIPMENTS.piaId });
	await loginAs(page, fixedTestUser(POSTAL_SHIPMENTS.samId), {
		startUrl: `/dashboard/${conferenceId}/student-documents`
	});
	expect(
		(await page.request.get(`/dashboard/${conferenceId}/documents/guardian-sheet/${pia}`)).status()
	).toBe(404);
	expect(
		(
			await page.request.get(
				`/dashboard/${conferenceId}/documents/guardian-sheets?sheet=${sven}&sheet=${pia}`
			)
		).status()
	).toBe(404);
});

test('participant care sees what is on its way and what may be lost', async ({ page }) => {
	await loginAs(page, fixedTestUser(POSTAL_SHIPMENTS.caraId), {
		startUrl: `/dashboard/${conferenceId}/team/postal-registration`
	});
	await expect(page.getByText(/Möglicherweise verloren \(seit mehr als 14 Tagen/)).toBeVisible();

	await page.getByRole('link', { name: /Möglicherweise verlorene ansehen/ }).click();
	await expect(page).toHaveURL(/team\/participants\?view=preset-participants-postal-lost/);
	await expect(page.getByText('Sina', { exact: false }).first()).toBeVisible();

	await page.goto(`/dashboard/${conferenceId}/team/stats`);
	await expect(page.getByRole('heading', { name: 'Post unterwegs' })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Geld unterwegs' })).toBeVisible();
});

test('nobody says the documents of somebody they do not supervise are sent', async ({ page }) => {
	await loginAs(page, fixedTestUser(POSTAL_SHIPMENTS.piaId), {
		startUrl: `/dashboard/${conferenceId}/documents`
	});
	const others = await page.request.post('/api/graphql', {
		headers: { 'x-locale': 'en' },
		data: {
			query: `query ($c: ID!) {
				conferenceParticipants(where: { conferenceId: { eq: $c } }) { id userId }
			}`,
			variables: { c: conferenceId }
		}
	});
	const { data } = await others.json();
	const own: string | undefined = data?.conferenceParticipants?.[0]?.id;
	const res = await page.request.post('/api/graphql', {
		headers: { 'x-locale': 'en' },
		data: {
			query: `mutation ($c: ID!, $ids: [ID!]) {
				reportPostalSent(conferenceId: $c, participantIds: $ids, sent: true)
			}`,
			// an id she cannot even read: a student of Sam's
			variables: { c: conferenceId, ids: [own, 'not-her-student'].filter(Boolean) }
		}
	});
	const body = await res.json();
	expect(body.errors?.[0]?.extensions?.code).toBe('FORBIDDEN');
});
