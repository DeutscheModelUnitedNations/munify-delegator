import { describe, expect, it } from 'vitest';
import { attachmentsWithin, pdfsReady } from './signedPdfAttachments';

const pdf = { key: 'k', fileName: 'Vertrag.pdf' };
const version = { title: 'Vertrag' };

describe('pdfsReady', () => {
	it('waits for every PDF of a signature made in the app', () => {
		expect(pdfsReady([{ via: 'DIGITAL', pdfFile: pdf, version }])).toBe(true);
		expect(
			pdfsReady([
				{ via: 'DIGITAL', pdfFile: pdf, version },
				{ via: 'DIGITAL', pdfFile: null, version }
			])
		).toBe(false);
	});

	it('does not wait for paper signatures, which have no PDF', () => {
		expect(
			pdfsReady([
				{ via: 'DIGITAL', pdfFile: pdf, version },
				{ via: 'PAPER', pdfFile: null, version }
			])
		).toBe(true);
	});
});

describe('attachmentsWithin', () => {
	const file = (size: number) => ({ fileName: 'a.pdf', bytes: new Uint8Array(size) });

	it('attaches every PDF', () => {
		expect(attachmentsWithin([file(3), file(4)], 10)).toEqual([
			{ filename: 'a.pdf', content: new Uint8Array(3), contentType: 'application/pdf' },
			{ filename: 'a.pdf', content: new Uint8Array(4), contentType: 'application/pdf' }
		]);
	});

	it('attaches none when together they are too big', () => {
		expect(attachmentsWithin([file(6), file(6)], 10)).toEqual([]);
	});
});
