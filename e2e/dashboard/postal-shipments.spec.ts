import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { POSTAL_SHIPMENTS } from '../seed/postalShipments';
import { codeOf } from '../support/errors';

// Documents in the post: a participant says theirs went and waits for them to arrive, a supervisor
// says so for the students whose papers they sent together, and participant care sees what is on
// its way and what may be lost.

const { conferenceId } = POSTAL_SHIPMENTS;
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test.describe.configure({ mode: 'serial' });

test('a participant says the documents are in the post, waits for them, and can take it back', async ({
	page
}) => {
	await loginAs(page, fixedTestUser(POSTAL_SHIPMENTS.piaId), {
		startUrl: `/dashboard/${conferenceId}/postal-registration`
	});
	await button(page, 'Ich habe die Unterlagen abgeschickt').click();

	await expect(page.getByRole('heading', { name: 'Ankunft', exact: true })).toBeVisible();
	await expect(page.getByText('Post braucht meist ein paar Tage')).toBeVisible();
	await expect(page.getByText(/als abgeschickt angegeben/)).toBeVisible();

	await button(page, 'Doch nicht abgeschickt').click();
	await expect(button(page, 'Ich habe die Unterlagen abgeschickt')).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Ankunft', exact: true })).toHaveCount(0);
});

test('a supervisor says the documents of the students they sent are in the post', async ({
	page
}) => {
	await loginAs(page, fixedTestUser(POSTAL_SHIPMENTS.samId), {
		startUrl: `/dashboard/${conferenceId}/postal-registration`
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

	await page.goto(`/dashboard/${conferenceId}/team/stats/organisation`);
	await expect(page.getByRole('heading', { name: 'Post unterwegs', exact: true })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Geld unterwegs', exact: true })).toBeVisible();
});

test('nobody says the documents of somebody they do not supervise are sent', async ({ page }) => {
	await loginAs(page, fixedTestUser(POSTAL_SHIPMENTS.piaId), {
		startUrl: `/dashboard/${conferenceId}/postal-registration`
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
	expect(codeOf(body)).toBe('FORBIDDEN');
});
