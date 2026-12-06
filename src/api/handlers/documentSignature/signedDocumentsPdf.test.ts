// @vitest-environment node
import { PDFDocument } from 'pdf-lib';
import { describe, expect, test, vi } from 'vitest';

const { findParticipant, readStoredFile } = vi.hoisted(() => ({
	findParticipant: vi.fn(),
	readStoredFile: vi.fn()
}));
vi.mock('#api/db/db', () => ({
	db: { query: { conferenceParticipant: { findFirst: findParticipant } } }
}));
vi.mock('../storedFile/storedFileService', () => ({ readStoredFile }));
const { renderReferencesPdf } = vi.hoisted(() => ({ renderReferencesPdf: vi.fn() }));
vi.mock('./referencesPdf', () => ({ referencedVersions: async () => [], renderReferencesPdf }));

const { mergePdfs, ownSignedDocumentsPdf, signedDocumentsPdf, signedPdfsInOrder } =
	await import('./signedDocumentsPdf');

const pdfOf = async (pages: number) => {
	const pdf = await PDFDocument.create();
	for (let page = 0; page < pages; page++) pdf.addPage();
	return pdf.save();
};

describe('mergePdfs', () => {
	test('puts the pages of every file after each other, leaving out what is no PDF', async () => {
		const merged = await mergePdfs([
			await pdfOf(2),
			new TextEncoder().encode('no pdf'),
			await pdfOf(3)
		]);
		expect((await PDFDocument.load(merged)).getPageCount()).toBe(5);
	});
});

describe('signedPdfsInOrder', () => {
	const signature = ({
		key,
		sortOrder,
		via = 'DIGITAL'
	}: {
		key: string | null;
		sortOrder: number;
		via?: 'DIGITAL' | 'PAPER';
	}) => ({ via, pdfFile: key ? { key } : null, document: { sortOrder } });

	test('orders the PDFs as the document list and skips paper signatures', () => {
		expect(
			signedPdfsInOrder([
				signature({ key: 'media', sortOrder: 2 }),
				signature({ key: null, sortOrder: 0, via: 'PAPER' }),
				signature({ key: 'contract', sortOrder: 1 })
			])
		).toEqual({ pending: false, keys: ['contract', 'media'] });
	});

	test('waits while a signature made in the app has no PDF yet', () => {
		expect(signedPdfsInOrder([signature({ key: null, sortOrder: 1 })]).pending).toBe(true);
	});
});

describe('signedDocumentsPdf', () => {
	const user = { givenName: 'Ada', familyName: 'Lovelace' };
	const signed = (key: string | null) => ({
		via: 'DIGITAL' satisfies 'DIGITAL' | 'PAPER',
		detailsSnapshot: null,
		version: { referencedVersionIds: [] },
		pdfFile: key ? { key } : null,
		document: { sortOrder: 1 }
	});

	const signer = (documentSignatures: ReturnType<typeof signed>[]) => ({
		conferenceId: 'c1',
		conference: { title: 'MUN-SH 2027' },
		delegationMember: { id: 'm1' },
		singleParticipant: null,
		conferenceSupervisor: null,
		user,
		documentSignatures
	});

	test('merges the PDFs, ends with the documents referred to and names the file', async () => {
		findParticipant.mockResolvedValue(signer([signed('a'), signed('b')]));
		readStoredFile.mockImplementation(() => pdfOf(1));
		renderReferencesPdf.mockImplementation(() => pdfOf(3));
		const pdf = await signedDocumentsPdf('p1');
		if (!pdf || pdf === 'pending') throw new Error('no PDF');
		expect(pdf.fileName).toBe('Anmeldeunterlagen - Ada Lovelace.pdf');
		expect((await PDFDocument.load(pdf.bytes)).getPageCount()).toBe(5);
	});

	test('has the signed documents alone when they refer to nothing', async () => {
		findParticipant.mockResolvedValue(signer([signed('a')]));
		readStoredFile.mockImplementation(() => pdfOf(1));
		renderReferencesPdf.mockResolvedValue(null);
		const pdf = await signedDocumentsPdf('p1');
		if (!pdf || pdf === 'pending') throw new Error('no PDF');
		expect((await PDFDocument.load(pdf.bytes)).getPageCount()).toBe(1);
	});

	test('waits for a PDF still being rendered, and has none without signatures', async () => {
		findParticipant.mockResolvedValue(signer([signed(null)]));
		expect(await signedDocumentsPdf('p1')).toBe('pending');
		findParticipant.mockResolvedValue(signer([]));
		expect(await signedDocumentsPdf('p1')).toBeNull();
		findParticipant.mockResolvedValue(undefined);
		expect(await signedDocumentsPdf('p1')).toBeNull();
	});

	test('answers nothing to somebody without a part in the conference', async () => {
		findParticipant.mockResolvedValue(undefined);
		expect(await ownSignedDocumentsPdf({ userId: 'u1', conferenceId: 'c1' })).toBeNull();
	});
});
