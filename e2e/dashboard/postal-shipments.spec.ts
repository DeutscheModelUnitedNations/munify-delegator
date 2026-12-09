import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { POSTAL_SHIPMENTS } from '../seed/postalShipments';

// Guardian sheets in the post: a minor says theirs went and waits for it to arrive, a supervisor
// says so for the students whose sheets they sent together, and participant care sees what is on
// its way and what may be lost. All of it on the documents page, the one way to the documents.

const { conferenceId } = POSTAL_SHIPMENTS;
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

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
	// the address step closes a while after going on (in CI later than the default 5 s), then
	// only the address kept under its heading is left
	await expect(address).toHaveCount(0, { timeout: 15_000 });
	await expect(page.locator('address')).toBeVisible();
	// she watched the guide before, so the sheet to download and print follows
	await expect(page.getByTestId('guardian-post')).toBeVisible();
	await button(page, 'Ich habe das Dokument abgeschickt').click();

	await expect(page.getByText('Post braucht meist ein paar Tage')).toBeVisible();
	await expect(page.getByText(/als abgeschickt angegeben/)).toBeVisible();

	await button(page, 'Doch nicht abgeschickt').click();
	await expect(button(page, 'Ich habe das Dokument abgeschickt')).toBeVisible();
	await expect(page.getByText('Post braucht meist ein paar Tage')).toHaveCount(0);
});

test('a supervisor says the sheets of the students they sent are in the post', async ({ page }) => {
	await loginAs(page, fixedTestUser(POSTAL_SHIPMENTS.samId), {
		startUrl: `/dashboard/${conferenceId}/documents`
	});
	const list = page.getByRole('table');
	const row = (name: string) => list.getByRole('row').filter({ hasText: name });

	// Sina's went a month ago and never came; Sven's are still here
	await expect(row('Sina Student')).toContainText('Seit 30 Tagen unterwegs');
	await expect(row('Sven Student')).toContainText('Nicht abgeschickt');
	await expect(button(page, 'Als abgeschickt angeben')).toBeDisabled();

	await row('Sven Student').getByRole('checkbox').check();
	await button(page, 'Als abgeschickt angeben').click();
	await expect(row('Sven Student')).toContainText('Unterwegs seit');
	await expect(row('Sven Student').getByRole('checkbox')).toHaveCount(0);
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
