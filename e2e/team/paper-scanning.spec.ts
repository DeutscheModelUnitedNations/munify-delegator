import type { Browser } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';
import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs, waitForHydration } from '../support/auth';
import {
	E2E_PAPER_ALAN_ID,
	E2E_PAPER_CARE_ID,
	E2E_PAPER_CONFERENCE_ID,
	E2E_PAPER_GRACE_ID,
	E2E_PAPER_SECOND_CONFERENCE_ID
} from '../seed/paperScanning';
import { addSignedSheet, guardianSheetOf, paperOf } from '../support/paperScans';
import { graphql } from '../support/graphql';

// Reading the paper: participant care uploads scans of guardian sheets and what the guardians
// signed is taken in, unattended; scanners deliver the same over WebDAV.

const conferenceId = E2E_PAPER_CONFERENCE_ID;
const grace = { conferenceId, userId: E2E_PAPER_GRACE_ID };

/** Somebody's stored scans and sheet readings, as participant care reads them. */
async function gracePaper(page: Page) {
	return paperOf({ page, ...grace });
}

/** What a guardian's lines read once signed: place, date and signature, read off a scan. */
const SIGNED_BY_SCAN = { guardianIndex: 0, signed: 'YES', placeDate: 'YES', source: 'SCAN' };

/** The fields of a sheet for one guardian, as its code names them. */
const SHEET_FIELDS = ['sheetGuardian1PlaceDate', 'sheetGuardian1Signature'];

/**
 * A scan as a sheet feeder makes it: each person's guardian sheet (Grace's only, by default), as the
 * app prints it, signed by the guardian, its blank back, then a page without a code.
 */
async function scannedSheets({
	browser,
	of = [grace]
}: {
	browser: Browser;
	of?: { conferenceId: string; userId: string }[];
}) {
	const pdf = await PDFDocument.create();
	for (const person of of) {
		await addSignedSheet({ pdf, sheet: await guardianSheetOf({ browser, person }) });
	}
	return Buffer.from(await pdf.save());
}

test('a batch of scans takes in a signed guardian sheet, unattended, and ignores pages without a code', async ({
	page,
	browser
}) => {
	test.setTimeout(90_000);
	const scan = await scannedSheets({ browser });
	await loginAs(page, fixedTestUser(E2E_PAPER_CARE_ID), {
		startUrl: `/dashboard/${conferenceId}/team/postal-registration`
	});
	await waitForHydration(page);
	expect((await gracePaper(page)).sheetReadings).toEqual([]);

	await page.getByRole('tab', { name: /^(dateien|files)$/i }).click();
	const batch = page.getByRole('region', { name: /gescannte unterlagen|scanned documents/i });
	await batch
		.locator('input[type="file"]')
		.setInputFiles({ name: 'stapel.pdf', mimeType: 'application/pdf', buffer: scan });

	await expect(batch.getByText(/grace/i).first()).toBeVisible({ timeout: 60_000 });
	// neither the blank back nor the page without a code is a problem
	await expect(batch.getByText(/kein code|no code/i)).toHaveCount(0);
	await expect.poll(async () => (await gracePaper(page)).sheetReadings).toEqual([SIGNED_BY_SCAN]);

	// her page is kept as a scan of hers
	expect((await gracePaper(page)).postalScans).toEqual([
		{ source: 'UPLOAD', fields: SHEET_FIELDS, file: { fileName: 'stapel_1.pdf' } }
	]);

	// the same file again keeps nothing twice
	await batch
		.locator('input[type="file"]')
		.setInputFiles({ name: 'stapel.pdf', mimeType: 'application/pdf', buffer: scan });
	await expect(batch.getByText(/schon vorhanden|there already/i)).toBeVisible({
		timeout: 60_000
	});
	expect((await gracePaper(page)).postalScans).toHaveLength(1);

	// on her card: the scan, which can be deleted
	await page.goto(`/dashboard/${conferenceId}/team/user/${E2E_PAPER_GRACE_ID}`);
	await waitForHydration(page);
	await page.getByRole('tab', { name: /formalitäten|formalities/i }).click();
	const scans = page.getByRole('list', { name: /scans der unterlagen|scans of the documents/i });
	await expect(scans.getByText('stapel_1.pdf')).toBeVisible();
	// the tab mounts the list afresh; a click before it settles opens no dialog
	const confirmDelete = page
		.getByRole('dialog')
		.getByRole('button', { name: /^(löschen|delete)$/i });
	await expect(async () => {
		await scans.getByRole('button', { name: /löschen|delete/i }).click({ timeout: 2_000 });
		await expect(confirmDelete).toBeVisible({ timeout: 2_000 });
	}).toPass({ timeout: 15_000 });
	await confirmDelete.click();
	await expect.poll(async () => (await gracePaper(page)).postalScans).toEqual([]);
});

test('a scanner delivers over WebDAV with a login of its owner, for all their conferences', async ({
	page,
	browser
}) => {
	test.setTimeout(120_000);
	await loginAs(page, fixedTestUser(E2E_PAPER_CARE_ID), {
		startUrl: `/dashboard/${conferenceId}/team/postal-registration`
	});
	await waitForHydration(page);
	// the logins are on the profile, whatever conference they deliver into; the files tab links there
	await page.getByRole('tab', { name: /^(dateien|files)$/i }).click();
	await page.getByRole('link', { name: /scanner einrichten|set up a scanner/i }).click();
	await expect(page).toHaveURL(/\/my-account\/scanners$/);
	await waitForHydration(page);
	const setup = page.locator('#main-content');
	await setup.getByLabel(/name des geräts|name of the device/i).fill('E2E Kopierer');
	await setup.getByRole('button', { name: /zugang anlegen|make a login/i }).click();
	const made = setup.getByRole('status');
	await expect(made).toContainText('E2E Kopierer');
	const [username, password] = await made.locator('code').allInnerTexts();

	const scan = await scannedSheets({ browser });
	const deliver = (secret: string, data = scan) =>
		page.request.put('/api/scans/stapel.pdf', {
			data,
			timeout: 90_000,
			headers: {
				'content-type': 'application/pdf',
				authorization: `Basic ${Buffer.from(`${username}:${secret}`).toString('base64')}`
			}
		});
	expect((await deliver('wrong')).status()).toBe(401);
	const before = (await gracePaper(page)).postalScans.length;
	expect((await deliver(password)).status()).toBe(201);
	// it is taken in after the scanner was answered
	await expect
		.poll(async () => (await gracePaper(page)).postalScans.length, { timeout: 60_000 })
		.toBe(before + 1);
	const { postalScans } = await gracePaper(page);
	expect(postalScans).toContainEqual(expect.objectContaining({ source: 'WEBDAV' }));

	// a stack of several people and conferences: each page is its person's
	const mixed = await scannedSheets({
		browser,
		of: [
			{ conferenceId: E2E_PAPER_SECOND_CONFERENCE_ID, userId: E2E_PAPER_ALAN_ID },
			{ conferenceId, userId: E2E_PAPER_GRACE_ID }
		]
	});
	expect((await deliver(password, mixed)).status()).toBe(201);
	await expect
		.poll(async () => (await gracePaper(page)).postalScans.length, { timeout: 60_000 })
		.toBe(before + 2);
	const alan = await paperOf({
		page,
		conferenceId: E2E_PAPER_SECOND_CONFERENCE_ID,
		userId: E2E_PAPER_ALAN_ID
	});
	expect(alan.postalScans).toEqual([
		{ source: 'WEBDAV', fields: SHEET_FIELDS, file: { fileName: 'stapel_1.pdf' } }
	]);
	expect(alan.sheetReadings).toEqual([SIGNED_BY_SCAN]);

	// a device of its own has a login of its own, and revoking one leaves the other
	await setup.getByLabel(/name des geräts|name of the device/i).fill('E2E Zweitgerät');
	await setup.getByRole('button', { name: /zugang anlegen|make a login/i }).click();
	const revoke = (name: string) =>
		setup.getByRole('button', { name: new RegExp(`(widerrufen|revoke): ${name}`, 'i') });
	await expect(revoke('E2E Zweitgerät').first()).toBeVisible();
	await revoke('E2E Kopierer').first().click();
	await page
		.getByRole('dialog')
		.last()
		.getByRole('button', { name: /^(löschen|delete)$/i })
		.click();
	await expect(revoke('E2E Zweitgerät').first()).toBeVisible();
	await expect.poll(async () => (await deliver(password)).status()).toBe(401);
});

test('a scanner login is its owner’s alone, and only for who manages participants', async ({
	page,
	browser
}) => {
	const make = 'mutation { createScannerAccess(name: "E2E fremd") { id } }';
	// signed in elsewhere first: `loginAs` takes landing under /my-account for the profile it asks to complete
	await loginAs(page, fixedTestUser(E2E_PAPER_CARE_ID), { startUrl: '/dashboard' });
	const id = (
		await graphql<{ createScannerAccess: { id: string } }>({ page, query: make, locale: 'de' })
	).data?.createScannerAccess.id;

	const other = await browser.newContext({ ignoreHTTPSErrors: true });
	const participant = await other.newPage();
	await loginAs(participant, fixedTestUser(E2E_PAPER_GRACE_ID), { startUrl: '/dashboard' });
	await participant.goto('/my-account/scanners');
	await waitForHydration(participant);
	await expect(participant.getByTestId('scanners-none')).toBeVisible();
	await expect(
		participant.getByRole('button', { name: /zugang anlegen|make a login/i })
	).toHaveCount(0);
	const codeOf = async (query: string) =>
		(await graphql({ page: participant, query, locale: 'de' })).errors?.[0]?.extensions?.code;
	expect(await codeOf(make)).toBe('FORBIDDEN');
	expect(await codeOf(`mutation { renewScannerAccess(id: "${id}") }`)).toBe('NOT_FOUND');
	expect(await codeOf(`mutation { deleteScannerAccess(id: "${id}") }`)).toBe('NOT_FOUND');
	const own = await graphql({
		page: participant,
		query: '{ myScanners { allowed accesses { id } } }',
		locale: 'de'
	});
	expect(own.data?.myScanners).toEqual({ allowed: false, accesses: [] });
	await other.close();
});
