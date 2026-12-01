import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, test } from 'vitest';
import { archivePath, buildArchive } from './archive';

describe('archivePath', () => {
	test('files a file by its purpose, id and name', () => {
		expect(archivePath({ fileId: 'f1', purpose: 'postalScan/scan', fileName: 'Scan 1.pdf' })).toBe(
			'files/postalScan/scan/f1-Scan 1.pdf'
		);
	});

	test('keeps names from leaving the folder or breaking paths', () => {
		expect(
			archivePath({ fileId: 'f1', purpose: 'postalScan/scan', fileName: '../../etc/pass:wd' })
		).toBe('files/postalScan/scan/f1-.._.._etc_pass_wd');
		expect(archivePath({ fileId: 'f2', purpose: 'x', fileName: null })).toBe('files/x/f2');
		expect(archivePath({ fileId: 'f3', purpose: 'x', fileName: 'Müller Übersicht.pdf' })).toBe(
			'files/x/f3-Müller Übersicht.pdf'
		);
	});
});

describe('buildArchive', () => {
	test('holds data.json, the report and the files', () => {
		const zip = buildArchive({
			data: { database: { user: [{ id: 'u1' }] } },
			reportName: 'Auskunft.pdf',
			report: new Uint8Array([37, 80, 68, 70]),
			files: [
				{
					fileId: 'f1',
					purpose: 'postalScan/scan',
					fileName: 'a.pdf',
					bytes: new Uint8Array([1, 2, 3])
				}
			]
		});
		const entries = unzipSync(zip);
		expect(Object.keys(entries).toSorted()).toEqual([
			'Auskunft.pdf',
			'data.json',
			'files/postalScan/scan/f1-a.pdf'
		]);
		expect(JSON.parse(strFromU8(entries['data.json']))).toEqual({
			database: { user: [{ id: 'u1' }] }
		});
		expect([...entries['files/postalScan/scan/f1-a.pdf']]).toEqual([1, 2, 3]);
	});
});
