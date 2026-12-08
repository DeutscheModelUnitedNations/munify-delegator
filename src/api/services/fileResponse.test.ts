import { describe, expect, test } from 'vitest';
import { fileNameOf } from '#lib/documents/guardianSheetDownload';
import { contentDisposition, pdfResponse } from './fileResponse';

describe('contentDisposition', () => {
	test('keeps a plain name', () => {
		expect(contentDisposition({ fileName: 'Resolution 1.pdf' })).toBe(
			`inline; filename="Resolution 1.pdf"; filename*=UTF-8''Resolution%201.pdf`
		);
	});

	test('names the file in full as UTF-8, with an ASCII fallback', () => {
		expect(contentDisposition({ fileName: "Rés (1)'s *final*!.pdf" })).toBe(
			`inline; filename="Res _1__s _final__.pdf"; filename*=UTF-8''R%C3%A9s%20%281%29%27s%20%2Afinal%2A%21.pdf`
		);
	});

	test('saves the file as an attachment when asked', () => {
		expect(contentDisposition({ fileName: 'a.pdf', disposition: 'attachment' })).toBe(
			`attachment; filename="a.pdf"; filename*=UTF-8''a.pdf`
		);
	});
});

describe('pdfResponse', () => {
	test('is a private download the browser reads the full name of', async () => {
		const response = pdfResponse({
			bytes: new Uint8Array([37, 80, 68, 70]),
			fileName: "Einverständnis (Lina O'Neill).pdf"
		});
		expect(response.headers.get('content-type')).toBe('application/pdf');
		expect(response.headers.get('cache-control')).toBe('private, no-store');
		expect(fileNameOf(response.headers.get('content-disposition'))).toBe(
			"Einverständnis (Lina O'Neill).pdf"
		);
		expect(new Uint8Array(await response.arrayBuffer())).toEqual(new Uint8Array([37, 80, 68, 70]));
	});
});
