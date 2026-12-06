import { guardianSheetPath } from '../../src/lib/documents/guardianSheetDownload';
import type { Browser, Page } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';
import { sheetAreas } from '../../src/lib/documents/guardianSheet';
import { penOn } from '../../src/lib/paperScan/scanSimulation';
import { fixedTestUser, loginAs } from './auth';

/** Paper for the scanning specs: guardian sheets as the app prints them, signed by a guardian. */

const A4 = { width: 595.28, height: 841.89 };

export async function gql(page: Page, query: string, variables: Record<string, unknown> = {}) {
	const res = await page.request.post('/api/graphql', {
		headers: { 'x-locale': 'de' },
		data: { query, variables }
	});
	return res.json();
}

/** What was read of one guardian's lines for one document. */
type SheetReading = { guardianIndex: number; signed: string; placeDate: string; source: string };

/** Somebody's stored scans and what their current guardian sheet reads, as participant care sees them. */
export async function paperOf({
	page,
	...who
}: {
	page: Page;
	conferenceId: string;
	userId: string;
}) {
	const result = await gql(
		page,
		`query {
			conferenceParticipants(where: {
				conferenceId: { eq: "${who.conferenceId}" }, userId: { eq: "${who.userId}" }
			}) {
				postalScans { source fields file { fileName } }
				guardianSheets { supersededAt readings { guardianIndex signed placeDate source } }
			}
		}`
	);
	const participant = result.data?.conferenceParticipants?.[0];
	const sheets: { supersededAt: string | null; readings: SheetReading[] }[] =
		participant?.guardianSheets ?? [];
	const current = sheets.find((sheet) => sheet.supersededAt === null);
	return {
		postalScans: participant?.postalScans ?? [],
		sheetReadings: current?.readings ?? []
	};
}

/**
 * `person`'s guardian sheet for one guardian, as they print it: issued and rendered by the app,
 * signed in as them in a context of their own.
 */
export async function guardianSheetOf({
	browser,
	person
}: {
	browser: Browser;
	person: { conferenceId: string; userId: string };
}) {
	const context = await browser.newContext({ ignoreHTTPSErrors: true });
	try {
		const page = await context.newPage();
		await loginAs(page, fixedTestUser(person.userId), { startUrl: '/dashboard' });
		const issued = await gql(
			page,
			`mutation ($c: ID!) {
				issueGuardianSheet(conferenceId: $c, guardianNames: ["Erika Muster"]) { id }
			}`,
			{ c: person.conferenceId }
		);
		const sheetId: unknown = issued.data?.issueGuardianSheet?.id;
		if (typeof sheetId !== 'string')
			throw new Error(`No guardian sheet: ${JSON.stringify(issued)}`);
		// rendered for the download
		const response = await page.request.get(
			guardianSheetPath({ conferenceId: person.conferenceId, sheetId })
		);
		if (!response.ok()) throw new Error(`The guardian sheet answered ${response.status()}`);
		return new Uint8Array(await response.body());
	} finally {
		await context.close();
	}
}

/**
 * Adds the signature page of a guardian sheet to `pdf` as a sheet feeder scans it: the guardian's
 * place, date and signature written on their lines, its blank back, then a page without a code.
 */
export async function addSignedSheet({ pdf, sheet }: { pdf: PDFDocument; sheet: Uint8Array }) {
	const printed = await PDFDocument.load(sheet);
	const [page] = await pdf.copyPages(printed, [printed.getPageCount() - 1]);
	pdf.addPage(page);
	const pen = penOn(page);
	for (const area of sheetAreas(1).areas) {
		pen.write({ x: area.x + 2, line: area.y + area.height, length: area.width * 0.6 });
	}
	pdf.addPage([A4.width, A4.height]);
	const stray = pdf.addPage([A4.width, A4.height]);
	for (let line = 0; line < 20; line++) stray.drawText('no code', { x: 60, y: 760 - line * 20 });
}
