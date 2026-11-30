// @vitest-environment node
import { readFile } from 'node:fs/promises';
import { PDFDocument } from 'pdf-lib';
import { describe, expect, it, vi } from 'vitest';
import { pdfText } from '#lib/paperScan/scanSimulation';
import { fetchedFallbackFonts } from './fallbackFontsOnDisk';
import { NAMES_IN_EVERY_SCRIPT } from './namesInEveryScript';
import { buildNsaCardsPdf, type NsaCardEntry } from './nsaCardsPdf';

vi.mock('./fallbackFonts', async () => ({
	fetchFallbackFont: (await import('./fallbackFontsOnDisk')).readFallbackFont
}));

// the typeface as the app hands it over (`nametagSheetImages`)
const font = (weight: 'Regular' | 'Bold') =>
	readFile(`typst-assets/fonts/Outfit-${weight}.ttf`).then((buffer) =>
		buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength)
	);

const card = (index: number): NsaCardEntry => ({
	givenName: 'Zoë',
	familyName: `Müller-Lüdenscheidt ${index}`,
	nsaName: 'Amnesty International',
	icon: null,
	cardNumber: 2,
	code: `HTTPS://DELEGATOR.EXAMPLE/ID/${'A'.repeat(180)}${index}`
});

describe('buildNsaCardsPdf', () => {
	it('sets four cards to a sheet', async () => {
		const bytes = await buildNsaCardsPdf({
			cards: [0, 1, 2, 3, 4].map(card),
			conferenceTitle: 'MUN-SH 2027',
			logo: null,
			cardLabel: (number) => `Card ${number}`,
			corporate: true,
			fonts: { regular: await font('Regular'), bold: await font('Bold') }
		});
		expect((await PDFDocument.load(bytes)).getPageCount()).toBe(2);
	});

	it('prints names with the letters of all of Latin, whatever their Unicode form', async () => {
		fetchedFallbackFonts.length = 0;
		const bytes = await buildNsaCardsPdf({
			// "Ștefănescu" decomposed: S + comma below, a + breve
			cards: [{ ...card(0), givenName: 'Łucja', familyName: 'S\u0326tefa\u0306nescu Ğülşen' }],
			conferenceTitle: 'MUN-SH 2027',
			logo: null,
			cardLabel: (number) => `Card ${number}`,
			corporate: true,
			fonts: { regular: await font('Regular'), bold: await font('Bold') }
		});
		const text = (await pdfText({ bytes })).texts.map(({ text }) => text).join(' ');
		expect(text).toContain('Łucja');
		expect(text).toContain('Ștefănescu');
		expect(text).toContain('Ğülşen');
		// all in Outfit: nothing else fetched
		expect(fetchedFallbackFonts).toEqual([]);
	});

	it('prints a name in every script without a "?"', { timeout: 30_000 }, async () => {
		const names = Object.values(NAMES_IN_EVERY_SCRIPT);
		const bytes = await buildNsaCardsPdf({
			cards: names.map((name, index) => ({
				...card(index),
				givenName: name,
				familyName: name,
				nsaName: name
			})),
			conferenceTitle: 'MUN-SH 2027',
			logo: null,
			cardLabel: (number) => `Card ${number}`,
			corporate: true,
			fonts: { regular: await font('Regular'), bold: await font('Bold') }
		});
		const pages = await PDFDocument.load(bytes).then((pdf) => pdf.getPageCount());
		expect(pages).toBe(Math.ceil(names.length / 4));
		for (let page = 0; page < pages; page++) {
			const text = (await pdfText({ bytes, page })).texts.map(({ text }) => text).join('');
			expect(text).not.toContain('?');
		}
	});
});
