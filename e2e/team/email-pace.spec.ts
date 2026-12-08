import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { E2E_EMAIL_PACE_CARE_ID, E2E_EMAIL_PACE_CONFERENCE_ID } from '../seed/emailPace';
import { graphql } from '../support/graphql';

// Participant care limits how many mails per second the conference's sweeps send, on the team's
// e-mail page; the value saves when the field is left.

async function storedPace(page: Page) {
	const result = await graphql({
		page,
		query: `query ($id: ID!) { conference(id: $id) { emailsPerSecond } }`,
		variables: {
			id: E2E_EMAIL_PACE_CONFERENCE_ID
		},
		locale: 'en'
	});
	const conference = result.data?.conference as { emailsPerSecond: number | null } | undefined;
	return conference?.emailsPerSecond;
}

const SET_PACE = `mutation ($c: ID!, $n: Int) {
	setConferenceEmailsPerSecond(conferenceId: $c, emailsPerSecond: $n)
}`;

test('participant care sets and lifts the sending pace', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_EMAIL_PACE_CARE_ID), {
		startUrl: `/dashboard/${E2E_EMAIL_PACE_CONFERENCE_ID}/team/emails`
	});

	const field = page.getByRole('spinbutton', {
		name: /E-Mails pro Sekunde|Emails per second/i
	});
	await expect(field).toBeVisible({ timeout: 15_000 });
	await expect(field).toHaveValue('');

	// out of range: an error, and nothing to save
	await field.fill('0');
	await expect(page.getByRole('alert').filter({ hasText: /1000/ })).toBeVisible();

	await field.fill('5');
	await expect(page.getByRole('alert').filter({ hasText: /1000/ })).toHaveCount(0);
	// leaving the field saves
	await field.press('Tab');
	await expect.poll(() => storedPace(page)).toBe(5);
	await expect(field).toHaveValue('5');

	// emptied, the limit is lifted
	await field.fill('');
	await field.press('Tab');
	await expect.poll(() => storedPace(page)).toBeNull();
});

test("an old link to the settings' e-mail tab opens the e-mail page", async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_EMAIL_PACE_CARE_ID), {
		startUrl: `/dashboard/${E2E_EMAIL_PACE_CONFERENCE_ID}/team/configuration?tab=emails`
	});
	await expect(page).toHaveURL(/\/team\/emails$/, { timeout: 15_000 });
	await expect(
		page.getByRole('spinbutton', { name: /E-Mails pro Sekunde|Emails per second/i })
	).toBeVisible();
});

test('the API refuses a pace out of range', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_EMAIL_PACE_CARE_ID));
	for (const n of [0, 1001]) {
		const result = await graphql({
			page,
			query: SET_PACE,
			variables: { c: E2E_EMAIL_PACE_CONFERENCE_ID, n },
			locale: 'en'
		});
		expect(result.errors?.length).toBeGreaterThan(0);
	}
	expect(await storedPace(page)).toBeNull();
});
