import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { compileTypst } from '#api/services/typst';
import { dataExportReportTypst, formatValue, MAX_REPORT_ROWS, type ReportLabels } from './report';

const labels: ReportLabels = {
	title: 'Auskunft über deine gespeicherten Daten',
	intro: 'Stand: 1. Dezember 2026.',
	facts: [{ label: 'Name', value: 'Erika Mustermann' }],
	contentsHeading: 'Was diese Auskunft enthält',
	contents: ['data.json: alles'],
	pseudonymsNote: 'Andere Personen erscheinen als Platzhalter.',
	information: [{ heading: 'Zwecke', text: 'Konferenzen organisieren.' }],
	privacyPolicy: { label: 'Datenschutzerklärung', url: 'https://example.org/privacy' },
	identityProviderHeading: 'Login-Konto',
	identityProviderText: 'Steht in data.json.',
	dataHeading: 'Deine Daten',
	noData: 'Keine Daten.',
	filesHeading: 'Dateien',
	noFiles: 'Keine',
	seeJson: '(in data.json)',
	yes: 'Ja',
	no: 'Nein',
	row: (number, total) => `Eintrag ${number} von ${total}`,
	moreRows: (count) => `${count} weitere`,
	footer: 'Auskunft nach Art. 15 DSGVO'
};

describe('formatValue', () => {
	const format = (value: unknown) => formatValue({ value, locale: 'de', labels });

	test('writes plain values readably', () => {
		expect(format(null)).toBe('–');
		expect(format(true)).toBe('Ja');
		expect(format(false)).toBe('Nein');
		expect(format(12.5)).toBe('12.5');
		expect(format(['a', 'b'])).toBe('a, b');
		expect(format('Text')).toBe('Text');
	});

	test('writes dates in German time', () => {
		expect(format(new Date('2026-06-01T10:00:00Z'))).toBe('01.06.2026, 12:00');
	});

	test('writes a calendar day (UTC midnight) as the day', () => {
		expect(format(new Date('2008-10-31T00:00:00Z'))).toBe('31.10.2008');
	});

	test('points long structured values to data.json', () => {
		expect(format({ field: 'termsAccepted', state: 'yes' })).toBe(
			'{"field":"termsAccepted","state":"yes"}'
		);
		expect(format({ type: 'doc', content: 'x'.repeat(400) })).toBe('(in data.json)');
	});
});

describe('dataExportReportTypst', () => {
	test('escapes what people wrote, so it never becomes markup', () => {
		const source = dataExportReportTypst({
			labels,
			lang: 'de',
			locale: 'de',
			tables: [{ title: 'Konto', rows: [{ globalNotes: '#import "x" = *fett* $1$' }] }],
			files: []
		});
		expect(source).toContain('\\#import "x" \\= \\*fett\\* \\$1\\$');
		expect(source).not.toMatch(/(?<!\\)#import "x"/);
	});

	test('lists at most MAX_REPORT_ROWS rows of a table and says how many more there are', () => {
		const rows = Array.from({ length: MAX_REPORT_ROWS + 2 }, (_, id) => ({ id: `r${id}` }));
		const source = dataExportReportTypst({
			labels,
			lang: 'de',
			locale: 'de',
			tables: [{ title: 'E-Mails', rows }],
			files: []
		});
		expect(source).toContain(`Eintrag ${MAX_REPORT_ROWS} von ${MAX_REPORT_ROWS + 2}`);
		expect(source).not.toContain(`Eintrag ${MAX_REPORT_ROWS + 1} von`);
		expect(source).toContain('2 weitere');
	});

	test('says when nothing is stored and no file is attached', () => {
		const source = dataExportReportTypst({
			labels,
			lang: 'de',
			locale: 'de',
			tables: [],
			files: []
		});
		expect(source).toContain('Keine Daten.');
		expect(source).toContain('Keine');
	});

	describe('compiled', () => {
		let dir: string;
		beforeEach(async () => {
			dir = await mkdtemp(join(tmpdir(), 'data-export-report-'));
		});
		afterEach(async () => {
			await rm(dir, { recursive: true, force: true });
		});

		test('compiles to a PDF', { timeout: 30_000 }, async () => {
			const source = dataExportReportTypst({
				labels,
				lang: 'de',
				locale: 'de',
				tables: [
					{
						title: 'Konto',
						rows: [
							{
								id: 'u1',
								givenName: 'Erika',
								birthday: new Date('2009-03-01T00:00:00Z'),
								globalNotes: 'Zeile 1\nZeile 2 – [Klammer] #hash',
								wantsJoinTeamInformation: false
							}
						]
					}
				],
				files: ['files/postalScan/scan/f1-Scan.pdf']
			});
			const pdf = await compileTypst({ dir, source });
			expect(new TextDecoder('latin1').decode(pdf.subarray(0, 5))).toBe('%PDF-');
		});
	});
});
