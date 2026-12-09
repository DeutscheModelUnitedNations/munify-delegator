// @vitest-environment node
import { PDFDocument } from 'pdf-lib';
import { describe, expect, test } from 'vitest';
import { pdfText } from '#lib/paperScan/scanSimulation';
import { withPageNumbers } from './pageNumbers';

const pdfOf = async (pages: number) => {
	const pdf = await PDFDocument.create();
	for (let page = 0; page < pages; page++) pdf.addPage([595.28, 841.89]);
	return pdf.save();
};

/** `files` one after the other, as the one PDF of everything signed merges them. */
const merge = async (files: Uint8Array[]) => {
	const merged = await PDFDocument.create();
	for (const file of files) {
		const source = await PDFDocument.load(file);
		for (const page of await merged.copyPages(source, source.getPageIndices()))
			merged.addPage(page);
	}
	return merged.save();
};

const textsOf = async ({ bytes, page }: { bytes: Uint8Array; page: number }) =>
	(await pdfText({ bytes, page })).texts.map(({ text }) => text).join(' ');

describe('withPageNumbers', () => {
	test('numbers every page, counted through the whole file', async () => {
		const bytes = await withPageNumbers(await pdfOf(3));
		expect(await textsOf({ bytes, page: 0 })).toContain('1');
		expect(await textsOf({ bytes, page: 2 })).toMatch(/3\D+3/);
	});

	test('counts on through merged files, replacing their own numbers', async () => {
		const merged = await merge([
			await withPageNumbers(await pdfOf(2)),
			await withPageNumbers(await pdfOf(2))
		]);
		const bytes = await withPageNumbers(merged);
		const { texts } = await pdfText({ bytes, page: 3 });
		const foot = texts.filter(({ baseline }) => baseline > 285).map(({ text }) => text);
		// one number, the new one: the earlier one is gone, not hidden
		expect(foot).toHaveLength(1);
		expect(foot[0]).toMatch(/4\D+4/);
	});
});
