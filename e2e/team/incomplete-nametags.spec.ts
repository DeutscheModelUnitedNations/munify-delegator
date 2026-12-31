import { readFile } from 'node:fs/promises';
import { test, expect, type Locator, type Page } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { E2E_ATTENDANCE_CARE_ID, E2E_ATTENDANCE_CONFERENCE_ID } from '../seed/attendance';

// The nametag files can leave out people whose registration still lacks something, who then stand
// in a file of their own. Ada holds a seat, with her payment and papers open. Reads only.

async function csvOf({ page, section, file }: { page: Page; section: Locator; file: string }) {
	const download = page.waitForEvent('download');
	await section.getByRole('button', { name: file }).click();
	return readFile(await (await download).path(), 'utf8');
}

for (const { title, file } of [
	{ title: 'Namensschild-Daten', file: 'Einzelteilnehmer*innen' },
	{ title: 'Namensschilder nach Tischen', file: 'Tisch' }
]) {
	test(`${title}: the switch moves incomplete registrations to their own file`, async ({
		page
	}) => {
		await loginAs(page, fixedTestUser(E2E_ATTENDANCE_CARE_ID), {
			startUrl: `/dashboard/${E2E_ATTENDANCE_CONFERENCE_ID}/team/downloads`
		});
		const section = page
			.locator('section')
			.filter({ has: page.getByRole('heading', { name: title, exact: true }) });
		const incomplete = section.getByRole('button', { name: 'Unvollständige Anmeldungen' });

		await expect(incomplete).toHaveCount(0);
		expect(await csvOf({ page, section, file })).toContain('Lovelace');

		await section
			.getByRole('checkbox', { name: 'Unvollständige Anmeldungen aussortieren' })
			.check();
		await expect(incomplete).toBeVisible();
		expect(await csvOf({ page, section, file })).not.toContain('Lovelace');
		expect(await csvOf({ page, section, file: 'Unvollständige Anmeldungen' })).toContain(
			'Lovelace'
		);
	});
}
