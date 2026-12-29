import { test, expect } from '../support/test';
import { fixedTestUser, loginAs, waitForHydration } from '../support/auth';
import {
	E2E_ATTENDANCE_ADA_ID,
	E2E_ATTENDANCE_CARE_ID,
	E2E_ATTENDANCE_CONFERENCE_ID
} from '../seed/attendance';

// Somebody at participant care's counter scans the QR code, which opens their digital nametag: the
// team's search, open on the other side of the counter, suggests them at once.

const NAMETAG = `/dashboard/${E2E_ATTENDANCE_CONFERENCE_ID}/registration-mode`;
const SUGGESTIONS = /gerade qr-code gescannt|just scanned the qr code/i;

const recorded = (request: { postData(): string | null }) =>
	request.postData()?.includes('recordNametagOpening') ?? false;

test('whoever scans the QR code at the counter is suggested in the team search', async ({
	page,
	browser
}) => {
	test.setTimeout(120_000);
	await loginAs(page, fixedTestUser(E2E_ATTENDANCE_CARE_ID), {
		startUrl: `/dashboard/${E2E_ATTENDANCE_CONFERENCE_ID}`
	});
	await waitForHydration(page);
	await page.keyboard.press('ControlOrMeta+k');
	const listbox = page.getByRole('listbox');
	await expect(listbox).toBeVisible();

	const phone = await browser.newContext({ ignoreHTTPSErrors: true });
	const ada = await phone.newPage();
	await loginAs(ada, fixedTestUser(E2E_ATTENDANCE_ADA_ID));
	const recording = ada.waitForResponse((response) => recorded(response.request()));
	await ada.goto(NAMETAG);
	expect(await (await recording).json()).toMatchObject({ data: { recordNametagOpening: true } });

	// the palette was open all along: the suggestion arrives by itself
	await expect(listbox.getByRole('group', { name: SUGGESTIONS })).toBeVisible();
	// in their group: the search history below may name the same person
	const suggestion = listbox
		.getByRole('group', { name: SUGGESTIONS })
		.getByRole('option', { name: /Ada|Testperson/ })
		.first();
	await expect(suggestion).toBeVisible();

	// they belong to the empty search only
	const search = page.getByPlaceholder(/konferenz suchen|or conferences/i);
	await search.fill('zz');
	await expect(listbox.getByRole('group', { name: SUGGESTIONS })).toHaveCount(0);
	await search.fill('');

	await suggestion.click();
	await expect(page).toHaveURL(new RegExp(E2E_ATTENDANCE_ADA_ID));

	// Participants cannot read who else scanned it
	const others = await ada.request.post('/api/graphql', {
		data: { query: '{ nametagOpenings { id } }' }
	});
	expect((await others.json()).data?.nametagOpenings).toEqual([]);
	await phone.close();
});
