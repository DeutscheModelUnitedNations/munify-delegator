import { test, expect } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { KIOSK } from '../seed/kiosk';

// Kiosk mode (docs/architecture/documents.md, "Kiosk mode"): participant care hands their own
// device to a person from the user card, with a PIN; the device shows only the person's documents,
// where they sign, and returns to the team's account with the PIN.

const participants = `/dashboard/${KIOSK.conferenceId}/team/participants`;

test.describe.configure({ mode: 'serial' });

test('participant care hands over their device, the person signs, the PIN takes it back', async ({
	page
}) => {
	await loginAs(page, fixedTestUser(KIOSK.careId), {
		startUrl: `${participants}?userCard=${KIOSK.kimId}`
	});
	const handover = page.getByTestId('kiosk-handover');
	await expect(handover).toBeVisible({ timeout: 15_000 });
	await handover.getByRole('button', { name: 'Gerät übergeben' }).click();

	const dialog = page.getByRole('dialog', { name: 'Gerät übergeben (Kiosk-Modus)' });
	await dialog.getByRole('button', { name: /Dieses Gerät/ }).click();
	const start = dialog.getByTestId('kiosk-start-here');
	await dialog.getByTestId('kiosk-pin').fill('12');
	await expect(start).toBeDisabled();
	await dialog.getByTestId('kiosk-pin').fill('2468');
	await start.click();

	// the device is the person's now, and nothing else of the app opens
	await page.waitForURL(/\/kiosk$/);
	await expect(page.getByTestId('kiosk-name')).toContainText('Kim Kiosk');
	await page.goto(participants);
	await page.waitForURL(/\/kiosk$/);

	await page.getByRole('button', { name: "Los geht's" }).click();
	await page.getByRole('button', { name: 'Meine Angaben stimmen' }).click();
	await page.getByRole('button', { name: 'Ja, das stimmt' }).click();
	await page.getByTestId('document-fill').getByRole('button', { name: 'Weiter' }).click();

	const signing = page.getByTestId('document-sign');
	const pad = signing.getByTestId('signature-pad');
	const box = await pad.boundingBox();
	if (!box) throw new Error('the signature pad is not on screen');
	await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.6);
	await page.mouse.down();
	await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.4, { steps: 8 });
	await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.6, { steps: 8 });
	await page.mouse.up();
	await signing.getByRole('button', { name: 'Verbindlich unterschreiben' }).click();

	// done: no download, no reset, just handing the device back
	const done = page.getByTestId('kiosk-done');
	await expect(done).toBeVisible();
	await expect(page.getByTestId('documents-reset')).toHaveCount(0);
	await done.getByTestId('kiosk-hand-back').click();
	const lock = page.getByTestId('kiosk-lock');
	await expect(lock).toBeVisible();

	// a wrong PIN counts, the right one goes back to the team's account
	await lock.getByText('Für das Team').click();
	await lock.getByTestId('kiosk-exit-pin').fill('1111');
	await lock.getByTestId('kiosk-exit-submit').click();
	await expect(lock.getByRole('alert')).toContainText('Noch 4 Versuche');
	await lock.getByTestId('kiosk-exit-pin').fill('2468');
	await lock.getByTestId('kiosk-exit-submit').click();
	await page.waitForURL((url) => !url.pathname.startsWith('/kiosk'));

	await page.goto(`${participants}?userCard=${KIOSK.kimId}`);
	await expect(page.getByTestId('kiosk-handover')).toHaveCount(0, { timeout: 15_000 });
});
