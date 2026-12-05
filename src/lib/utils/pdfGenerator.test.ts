// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PDFDocument } from 'pdf-lib';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { defaultLayout } from '#lib/helpers/documentLayout';

// The certificate as the generator draws it onto the conference's template.

const downloads: Uint8Array[] = [];
vi.mock('#lib/api/fallbackFonts', async () => ({
	fetchFallbackFont: (await import('#lib/api/fallbackFontsOnDisk')).readFallbackFont
}));
vi.mock('#lib/utils/downloadHelpers', () => ({
	downloadPDF: ({ bytes }: { bytes: Uint8Array }) => downloads.push(bytes)
}));
vi.mock('svelte-sonner', () => ({ toast: { error: vi.fn() } }));

const { downloadCompleteCertificate } = await import('./pdfGenerator');

/** The browser the generator runs in: its origin, and the fonts as the app serves them. */
beforeEach(() => {
	downloads.length = 0;
	vi.stubGlobal('window', {
		location: { origin: 'https://delegator.test', href: 'https://delegator.test/' }
	});
	vi.stubGlobal('fetch', async (path: string) => {
		const file = readFileSync(fileURLToPath(new URL(`../../../static${path}`, import.meta.url)));
		return new Response(file);
	});
});
afterEach(() => vi.unstubAllGlobals());

async function blankTemplate() {
	const pdf = await PDFDocument.create();
	pdf.addPage([842, 595]);
	return `data:application/pdf;base64,${Buffer.from(await pdf.save()).toString('base64')}`;
}

const data = { fullName: 'Ada Lovelace', code: 'ABC123', sessions: ['Eröffnung', 'Abschluss'] };

describe('downloadCompleteCertificate', () => {
	test('draws the certificate onto the template', { timeout: 60_000 }, async () => {
		await downloadCompleteCertificate({
			data,
			certificate: await blankTemplate(),
			fileName: 'certificate.pdf',
			layout: defaultLayout('certificate'),
			corporate: false
		});
		expect(downloads).toHaveLength(1);
		const pdf = await PDFDocument.load(downloads[0]);
		expect(pdf.getPageCount()).toBe(1);
		expect(pdf.getPage(0).getSize()).toEqual({ width: 842, height: 595 });
	});

	test('refuses without a template, a name or a code', async () => {
		const certificate = await blankTemplate();
		const args = { fileName: 'c.pdf', corporate: true };
		await expect(
			downloadCompleteCertificate({ ...args, data, certificate: undefined })
		).rejects.toThrow();
		await expect(
			downloadCompleteCertificate({ ...args, certificate, data: { ...data, fullName: '' } })
		).rejects.toThrow('Full name');
		await expect(
			downloadCompleteCertificate({ ...args, certificate, data: { ...data, code: '' } })
		).rejects.toThrow('signed code');
		expect(downloads).toHaveLength(0);
	});
});
