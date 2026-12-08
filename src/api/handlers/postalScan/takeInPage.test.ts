import { beforeEach, describe, expect, test, vi } from 'vitest';
import { takeInPage } from './takeInPage';

const { findPostalScan, keepPostalScan, applyGuardianSheetReadings } = vi.hoisted(() => ({
	findPostalScan: vi.fn(),
	keepPostalScan: vi.fn(),
	applyGuardianSheetReadings: vi.fn()
}));
vi.mock('./postalScanService', () => ({ findPostalScan, keepPostalScan }));
vi.mock('#api/handlers/documentSignature/guardianSheetService', () => ({
	applyGuardianSheetReadings
}));

const storeFile = vi.fn<() => Promise<string | undefined>>();
const signed = { field: 'sheetGuardian1Signature', state: 'yes' } as const;
const dated = { field: 'sheetGuardian1PlaceDate', state: 'yes' } as const;
const take = ({
	readings,
	ofSheet = true
}: {
	readings: Parameters<typeof takeInPage>[0]['readings'];
	ofSheet?: boolean;
}) =>
	takeInPage({
		participantId: 'ada',
		source: 'WEBDAV',
		uploadedById: 'care',
		page: ofSheet
			? {
					pageKey: 'code:1',
					fields: ['sheetGuardian1Signature'],
					sheetId: 'sheet',
					documentId: 'contract'
				}
			: { pageKey: 'code:1', fields: ['sheetGuardian1Signature'] },
		readings,
		storeFile
	});

beforeEach(() => {
	vi.clearAllMocks();
	findPostalScan.mockResolvedValue(undefined);
	keepPostalScan.mockResolvedValue('stored');
	storeFile.mockResolvedValue('file');
	applyGuardianSheetReadings.mockResolvedValue('applied');
});

describe('takeInPage', () => {
	test('keeps a new page and takes it into its document on the sheet, with only what is printed on it', async () => {
		findPostalScan.mockResolvedValueOnce(undefined).mockResolvedValue({ id: 'scan', readings: [] });
		expect(await take({ readings: [signed, dated] })).toBe('stored');
		expect(keepPostalScan).toHaveBeenCalledWith(
			expect.objectContaining({ fileId: 'file', readings: [signed] })
		);
		expect(applyGuardianSheetReadings).toHaveBeenCalledWith({
			participantId: 'ada',
			sheetId: 'sheet',
			documentId: 'contract',
			readings: [signed],
			scanId: 'scan'
		});
	});

	test('stores nothing of a page kept already, but takes in what it says', async () => {
		findPostalScan.mockResolvedValue({ id: 'scan', readings: [signed] });
		expect(await take({ readings: [signed] })).toBe('known');
		expect(storeFile).not.toHaveBeenCalled();
		expect(applyGuardianSheetReadings).toHaveBeenCalledOnce();
	});

	test('answers what was decided under the lock, when another delivery came first', async () => {
		keepPostalScan.mockResolvedValue('known');
		expect(await take({ readings: [signed] })).toBe('known');
	});

	test('changes nothing of a page whose file is not there yet', async () => {
		storeFile.mockResolvedValue(undefined);
		expect(await take({ readings: [signed] })).toBeNull();
		expect(keepPostalScan).not.toHaveBeenCalled();
		expect(applyGuardianSheetReadings).not.toHaveBeenCalled();
	});

	test('only keeps a page of no sheet', async () => {
		expect(await take({ readings: [signed], ofSheet: false })).toBe('stored');
		expect(applyGuardianSheetReadings).not.toHaveBeenCalled();
	});
});
