// @vitest-environment node
import { existsSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { decodePDFRawStream, PDFArray, PDFDocument, PDFRawStream } from 'pdf-lib';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { NAMES_IN_EVERY_SCRIPT } from '#lib/api/namesInEveryScript';
import { committeeTextToTypst } from '#lib/guide/guideTypst';
import { signedDocumentToTypst } from '#lib/documents/documentTypst';
import { signaturePlacementsOf } from '#lib/documents/guardianSheet';
import { referencesToTypst } from '#lib/documents/referencesTypst';
import { pdfText as pdfTextOf } from '#lib/paperScan/scanSimulation';
import { guardianSheetToTypst, SIGNATURE_LABEL } from '#lib/documents/guardianSheetTypst';
import { sampleGuardianSheetInput, signedDocumentInput } from '#lib/documents/testContent';
import { paperToTypst } from '#lib/helpers/paperTypst';
import {
	compileAndQueryTypst,
	compileTypst,
	copyBrandLogo,
	typstFontArgs,
	withTempDir
} from './typst';

/**
 * The templates compiled by the real compiler with the shipped fonts: a template that stops
 * compiling, or a font that is no longer found, fails here and not when someone exports.
 */

const logo =
	'<svg xmlns="http://www.w3.org/2000/svg" width="80" height="40"><rect width="80" height="40" fill="#01548F"/></svg>';

const paragraph = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] });

const longText =
	'Strom, Wasser und Zahlungsverkehr hängen an digitalen Netzen – „Angriffe“ treffen die Versorgung. - = // + # * _';

let dir: string;
beforeEach(async () => {
	dir = await mkdtemp(join(tmpdir(), 'typst-test-'));
	await writeFile(join(dir, 'logo.svg'), logo);
});
afterEach(async () => {
	await rm(dir, { recursive: true, force: true });
});

/** The PDF's bytes as Latin-1 text, to look for the names of embedded fonts. */
const pdfText = (pdf: Buffer) => pdf.toString('latin1');

/**
 * How many glyphs Typst drew as the empty box (.notdef, glyph 0) because no font had the
 * character: Typst writes each glyph as four hex digits in the `TJ` arrays of the pages.
 */
async function missingGlyphs(pdf: Buffer) {
	const document = await PDFDocument.load(new Uint8Array(pdf));
	let missing = 0;
	for (const page of document.getPages()) {
		const contents = page.node.Contents();
		const streams =
			contents instanceof PDFArray
				? contents.asArray().map((ref) => document.context.lookup(ref))
				: [contents];
		for (const stream of streams) {
			if (!(stream instanceof PDFRawStream)) continue;
			const text = Buffer.from(decodePDFRawStream(stream).decode()).toString('latin1');
			for (const [, glyphs] of text.matchAll(/<([0-9A-F]*)>/gi)) {
				missing += (glyphs.match(/.{4}/g) ?? []).filter((glyph) => glyph === '0000').length;
			}
		}
	}
	return missing;
}

const names = Object.values(NAMES_IN_EVERY_SCRIPT);

describe('withTempDir', () => {
	test('hands over a fresh folder and removes it with what was put in it', async () => {
		let used = '';
		const answer = await withTempDir({
			prefix: 'with-temp-dir-',
			run: async (dir) => {
				used = dir;
				await writeFile(join(dir, 'source.typ'), 'Hallo');
				return 42;
			}
		});
		expect(answer).toBe(42);
		expect(used).toContain('with-temp-dir-');
		expect(existsSync(used)).toBe(false);
	});

	test('removes the folder when the work fails too', async () => {
		let used = '';
		await expect(
			withTempDir({
				prefix: 'with-temp-dir-',
				run: async (dir) => {
					used = dir;
					throw new Error('compile failed');
				}
			})
		).rejects.toThrow('compile failed');
		expect(existsSync(used)).toBe(false);
	});
});

describe('typstFontArgs', () => {
	test('points the compiler at the fonts of the checkout', () => {
		expect(typstFontArgs()).toEqual(['--font-path', join(process.cwd(), 'typst-assets', 'fonts')]);
	});

	test('passes nothing where the folder is missing', () => {
		expect(typstFontArgs('/nonexistent')).toEqual([]);
	});
});

describe('copyBrandLogo', () => {
	test('copies the official mark in colour and white', async () => {
		for (const brand of ['dmun', 'mun-sh', 'munbw'] as const) {
			expect(await copyBrandLogo({ brand, dir })).toEqual({
				path: `${brand}-lang.svg`,
				darkPath: `${brand}-lang-darkmode.svg`,
				clearSpace: true
			});
		}
	});

	test('is undefined without the assets', async () => {
		expect(await copyBrandLogo({ brand: 'mun-sh', dir, assets: '/nonexistent' })).toBeUndefined();
	});
});

describe('templates', () => {
	test('a paper of several pages compiles in Outfit', { timeout: 30_000 }, async () => {
		const source = paperToTypst({
			content: {
				type: 'doc',
				content: [
					{ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Lage' }] },
					...Array.from({ length: 30 }, () => paragraph(longText)),
					{ type: 'blockquote', content: [paragraph('Zitat')] },
					{
						type: 'orderedList',
						content: [{ type: 'listItem', content: [paragraph('eins')] }]
					}
				]
			},
			meta: {
				paperType: 'Positionspapier',
				entityName: 'Kenia',
				committeeLine: 'Sicherheitsrat (SR)',
				committeeLabel: 'Gremium',
				topic: 'Cyberraum',
				topicLabel: 'Thema',
				disclaimer: 'Simulation',
				documentNumber: 'PP-2027-ABCDEF'
			},
			branding: {
				conferenceName: 'MUN-SH 2027',
				brand: 'mun-sh',
				lang: 'de',
				logo: await copyBrandLogo({ brand: 'mun-sh', dir })
			}
		});
		const pdf = await compileTypst({ dir, source });
		expect(pdfText(pdf).startsWith('%PDF')).toBe(true);
		expect(pdfText(pdf)).toContain('Outfit');
	});

	test('a committee text compiles in Outfit', { timeout: 30_000 }, async () => {
		const source = committeeTextToTypst({
			doc: {
				type: 'doc',
				content: [
					paragraph(longText),
					{ type: 'callout', attrs: { color: 'warning' }, content: [paragraph('Achtung')] },
					{ type: 'toggle', attrs: { summary: 'Mehr' }, content: [paragraph('Inhalt')] }
				]
			},
			images: new Map(),
			header: {
				conference: 'MUNBW 2027',
				committee: 'Generalversammlung (GV)',
				agendaItem: 'Schutz kritischer Infrastruktur im Cyberraum',
				agendaItemLabel: 'Thema',
				logo: await copyBrandLogo({ brand: 'munbw', dir }),
				brand: 'munbw',
				lang: 'de'
			}
		});
		const pdf = await compileTypst({ dir, source });
		expect(pdfText(pdf)).toContain('Outfit');
	});
});

describe('signed documents', () => {
	// ticked and empty boxes, a choice and a text answer, then the proof
	test('a signed document compiles', { timeout: 30_000 }, async () => {
		const source = signedDocumentToTypst(
			signedDocumentInput({
				facts: { minor: true, participation: 'DELEGATE' },
				// a full SHA-256, which once ran into the next column
				version: { number: 2, hash: 'f'.repeat(64) },
				brand: 'munbw',
				logo: await copyBrandLogo({ brand: 'munbw', dir })
			})
		);
		const pdf = await compileTypst({ dir, source });
		expect(pdfText(pdf).startsWith('%PDF')).toBe(true);
	});

	test('a guardian sheet compiles', { timeout: 30_000 }, async () => {
		const source = guardianSheetToTypst({
			...sampleGuardianSheetInput,
			brand: 'mun-sh',
			logo: await copyBrandLogo({ brand: 'mun-sh', dir })
		});
		const pdf = await compileTypst({ dir, source });
		expect(pdfText(pdf).startsWith('%PDF')).toBe(true);
	});

	test(
		'a guardian sheet reports a whole signature block per document',
		{ timeout: 30_000 },
		async () => {
			const [media] = sampleGuardianSheetInput.documents;
			const long = { ...media, blocks: Array.from({ length: 14 }, () => media.blocks).flat() };
			const documents = [long, { ...media, documentId: 'second' }];
			const { pdf, reported } = await compileAndQueryTypst({
				dir,
				source: guardianSheetToTypst({ ...sampleGuardianSheetInput, documents }),
				label: SIGNATURE_LABEL
			});
			expect(pdfText(pdf).startsWith('%PDF')).toBe(true);
			const placements = signaturePlacementsOf({ reported, documentCount: 2 });
			expect(placements).not.toBeNull();
			const [first, second] = placements ?? [];
			expect(first.page).toBeGreaterThan(1);
			expect(second.page).toBe(first.page + 1);
		}
	);
});

describe('referenced documents', () => {
	test('compile as a PDF of their own', { timeout: 30_000 }, async () => {
		const source = referencesToTypst({
			brand: 'mun-sh',
			lang: 'de',
			conference: 'MUN-SH 2027',
			references: sampleGuardianSheetInput.references,
			labels: { version: 'Fassung', references: 'Verwiesene Dokumente' }
		});
		const pdf = await compileTypst({ dir, source });
		expect(pdfText(pdf).startsWith('%PDF')).toBe(true);
	});
});

describe('guardian sheet signatures', () => {
	test(
		'a signature never stands alone on its page, wherever the text ends',
		{ timeout: 120_000 },
		async () => {
			const [media] = sampleGuardianSheetInput.documents;
			for (const repeats of [3, 4, 5, 6, 7, 8, 9]) {
				const blocks = [
					...Array.from({ length: repeats }, () => media.blocks).flat(),
					'Schlusssatz des Dokuments.'
				];
				const { pdf, reported } = await compileAndQueryTypst({
					dir,
					source: guardianSheetToTypst({
						...sampleGuardianSheetInput,
						documents: [{ ...media, blocks }],
						references: []
					}),
					label: SIGNATURE_LABEL
				});
				const [placement] = signaturePlacementsOf({ reported, documentCount: 1 }) ?? [];
				expect(placement, `${repeats} repeats`).toBeDefined();
				const { texts } = await pdfTextOf({ bytes: new Uint8Array(pdf), page: placement.page - 1 });
				const page = texts.map(({ text }) => text).join(' ');
				expect(page, `${repeats} repeats`).toContain('Schlusssatz');
			}
		}
	);
});

describe('marks followed by brackets', () => {
	// #572: the text after a mark read as more arguments of its call
	const followed = {
		type: 'paragraph',
		content: [
			{ type: 'text', text: 'Artikel 113 ', marks: [{ type: 'bold' }] },
			{ type: 'text', text: '(Quelle 6) ' },
			{ type: 'text', text: 'a', marks: [{ type: 'italic' }] },
			{ type: 'text', text: '.b ' },
			{ type: 'text', text: 'c', marks: [{ type: 'underline' }] },
			{ type: 'text', text: '[d]' },
			{ type: 'hardBreak' },
			{ type: 'text', text: '(e)' }
		]
	};

	test('a paper compiles', { timeout: 30_000 }, async () => {
		const source = paperToTypst({
			content: { type: 'doc', content: [followed] },
			meta: {
				paperType: 'Positionspapier',
				committeeLabel: 'Gremium',
				topicLabel: 'Thema',
				disclaimer: 'Simulation'
			},
			branding: { conferenceName: 'MUN-SH 2027', brand: 'mun-sh', lang: 'de' }
		});
		expect(pdfText(await compileTypst({ dir, source })).startsWith('%PDF')).toBe(true);
	});

	test('a committee text compiles', { timeout: 30_000 }, async () => {
		const source = committeeTextToTypst({
			doc: { type: 'doc', content: [followed] },
			images: new Map(),
			header: {
				conference: 'MUNBW 2027',
				committee: 'GV',
				agendaItem: 'Cyberraum',
				agendaItemLabel: 'Thema',
				brand: 'munbw',
				lang: 'de'
			}
		});
		expect(pdfText(await compileTypst({ dir, source })).startsWith('%PDF')).toBe(true);
	});
});

describe('every script', () => {
	test('a missing glyph is counted', { timeout: 30_000 }, async () => {
		// a private-use character no font has, between letters Outfit and Go Noto have
		const source = '#set text(font: ("Outfit", "Go Noto Kurrent"))\nAb \\u{10FFFD} Ан';
		const pdf = await compileTypst({ dir, source });
		expect(await missingGlyphs(pdf)).toBe(1);
	});

	test(
		'a paper prints names in every script, in Go Noto where Outfit ends',
		{ timeout: 30_000 },
		async () => {
			const source = paperToTypst({
				content: { type: 'doc', content: names.map(paragraph) },
				meta: {
					paperType: 'Positionspapier',
					entityName: NAMES_IN_EVERY_SCRIPT.arabic,
					committeeLine: NAMES_IN_EVERY_SCRIPT.chinese,
					committeeLabel: 'Gremium',
					topic: NAMES_IN_EVERY_SCRIPT.devanagari,
					topicLabel: 'Thema',
					disclaimer: 'Simulation',
					documentNumber: 'PP-2027-ABCDEF'
				},
				branding: {
					conferenceName: NAMES_IN_EVERY_SCRIPT.cyrillic,
					brand: 'dmun',
					lang: 'de',
					logo: await copyBrandLogo({ brand: 'dmun', dir })
				}
			});
			const pdf = await compileTypst({ dir, source });
			expect(await missingGlyphs(pdf)).toBe(0);
			expect(pdfText(pdf)).toContain('GoNotoKurrent');
			// 﨑 is only in CJK Extra
			expect(pdfText(pdf)).toContain('GoNotoCJKExtra');
		}
	);

	test('a committee text prints names in every script', { timeout: 30_000 }, async () => {
		const source = committeeTextToTypst({
			doc: {
				type: 'doc',
				content: [
					...names.map(paragraph),
					{ type: 'callout', attrs: { color: 'warning' }, content: [paragraph(names.join(' '))] }
				]
			},
			images: new Map(),
			header: {
				conference: NAMES_IN_EVERY_SCRIPT.hebrew,
				committee: NAMES_IN_EVERY_SCRIPT.thai,
				agendaItem: NAMES_IN_EVERY_SCRIPT.korean,
				agendaItemLabel: 'Thema',
				logo: undefined,
				brand: 'munbw',
				lang: 'de'
			}
		});
		expect(await missingGlyphs(await compileTypst({ dir, source }))).toBe(0);
	});
});
