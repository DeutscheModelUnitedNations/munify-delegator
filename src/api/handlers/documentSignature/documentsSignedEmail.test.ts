// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import type { RenderedEmail } from '../email/emailDelivery';

vi.mock('$app/env/private', () => ({
	DATABASE_URL: '',
	DATABASE_POOL_SIZE: 1,
	REDIS_URL: undefined
}));

const { findParticipant, readStoredFile, sendOnceByHand } = vi.hoisted(() => ({
	findParticipant: vi.fn(),
	readStoredFile: vi.fn(),
	sendOnceByHand: vi.fn()
}));
vi.mock('#api/db/db', () => ({
	db: {
		query: {
			conferenceParticipant: { findFirst: findParticipant }
		}
	},
	schema: {}
}));
vi.mock('#api/pubsub', () => ({ emailLogPubsub: { updated: () => undefined } }));
vi.mock('../storedFile/storedFileService', () => ({ readStoredFile }));
vi.mock('../email/emailDelivery', async (original) => ({
	...(await original<typeof import('../email/emailDelivery')>()),
	loadWording: async () => ({ texts: [], footers: [] }),
	sendOnceByHand
}));

const { sendDocumentsSignedEmail } = await import('./documentsSignedEmail');

/** A PDF of one page, as a signature's stored one. */
const onePage = async () => {
	const pdf = await PDFDocument.create();
	pdf.addPage();
	return pdf.save();
};
const pagesOf = async (content: unknown) =>
	content instanceof Uint8Array ? (await PDFDocument.load(content)).getPageCount() : 0;

const signature = (
	id: string,
	{ via = 'DIGITAL', pdf = true }: { via?: 'DIGITAL' | 'PAPER'; pdf?: boolean } = {}
) => ({
	id,
	via,
	signedAt: new Date('2026-12-06T10:00:00Z'),
	version: { title: `Dokument ${id}`, number: 1 },
	pdfFile: pdf ? { key: `key-${id}`, fileName: `Dokument ${id}.pdf` } : null,
	document: { sortOrder: id.charCodeAt(0) }
});

const participantWith = (signatures: ReturnType<typeof signature>[]) => ({
	conferenceId: 'c1',
	conference: { title: 'MUNBW 2026', timezone: 'Europe/Berlin' },
	user: {
		id: 'u1',
		email: 'ada@example.org',
		givenName: 'Ada',
		familyName: 'Lovelace',
		locale: 'de',
		birthday: null
	},
	documentSignatures: signatures
});

/** The mail `sendOnceByHand` was asked to send last. */
async function sentMail(): Promise<RenderedEmail> {
	const render: () => Promise<RenderedEmail> = sendOnceByHand.mock.calls.at(-1)?.[0].render;
	return render();
}

beforeEach(() => {
	vi.clearAllMocks();
	sendOnceByHand.mockResolvedValue(undefined);
	readStoredFile.mockImplementation(onePage);
});

describe('sendDocumentsSignedEmail', () => {
	test('sends the PDFs of every signature merged into one, once for the set', async () => {
		findParticipant.mockResolvedValue(participantWith([signature('a'), signature('b')]));
		await sendDocumentsSignedEmail({ participantId: 'p1', origin: 'https://app.test' });

		expect(sendOnceByHand).toHaveBeenCalledWith(
			expect.objectContaining({
				kind: 'DOCUMENTS_SIGNED',
				subjectKey: 'a,b',
				to: 'ada@example.org'
			})
		);
		const mail = await sentMail();
		expect(mail.attachments?.map((file) => file.filename)).toEqual([
			'Anmeldeunterlagen - Ada Lovelace.pdf'
		]);
		expect(mail.attachments?.[0]?.contentType).toBe('application/pdf');
		expect(await pagesOf(mail.attachments?.[0]?.content)).toBe(2);
	});

	test('waits while a PDF is still being rendered', async () => {
		findParticipant.mockResolvedValue(
			participantWith([signature('a'), signature('b', { pdf: false })])
		);
		await sendDocumentsSignedEmail({ participantId: 'p1', origin: undefined });
		expect(sendOnceByHand).not.toHaveBeenCalled();
	});

	test('does not wait for a paper signature, and attaches what there is', async () => {
		findParticipant.mockResolvedValue(
			participantWith([signature('a'), signature('b', { via: 'PAPER', pdf: false })])
		);
		await sendDocumentsSignedEmail({ participantId: 'p1', origin: undefined });
		const [attachment] = (await sentMail()).attachments ?? [];
		expect(await pagesOf(attachment?.content)).toBe(1);
		expect(readStoredFile).toHaveBeenCalledOnce();
	});

	test('sends once per set of signatures, a new set again', async () => {
		findParticipant.mockResolvedValue(participantWith([signature('a')]));
		await sendDocumentsSignedEmail({ participantId: 'p1', origin: undefined });
		findParticipant.mockResolvedValue(participantWith([signature('a'), signature('c')]));
		await sendDocumentsSignedEmail({ participantId: 'p1', origin: undefined });
		// whether a set went already is `sendOnceByHand`'s to decide, under its lock
		expect(sendOnceByHand.mock.calls.map(([sent]) => sent.subjectKey)).toEqual(['a', 'a,c']);
	});
});
