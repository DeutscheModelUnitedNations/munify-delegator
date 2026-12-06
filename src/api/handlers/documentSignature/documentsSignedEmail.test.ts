// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { RenderedEmail } from '../email/emailDelivery';

vi.mock('$app/env/private', () => ({
	DATABASE_URL: '',
	DATABASE_POOL_SIZE: 1,
	REDIS_URL: undefined
}));

const { findParticipant, findLog, readStoredFile, sendByHand } = vi.hoisted(() => ({
	findParticipant: vi.fn(),
	findLog: vi.fn(),
	readStoredFile: vi.fn(),
	sendByHand: vi.fn()
}));
vi.mock('#api/db/db', () => ({
	db: {
		query: {
			conferenceParticipant: { findFirst: findParticipant },
			emailLog: { findFirst: findLog }
		}
	},
	schema: {}
}));
vi.mock('#api/pubsub', () => ({ emailLogPubsub: { updated: () => undefined } }));
vi.mock('../storedFile/storedFileService', () => ({ readStoredFile }));
vi.mock('../email/emailDelivery', async (original) => ({
	...(await original<typeof import('../email/emailDelivery')>()),
	loadWording: async () => ({ texts: [], footers: [] }),
	sendByHand
}));

const { sendDocumentsSignedEmail } = await import('./documentsSignedEmail');

const signature = (
	id: string,
	{ via = 'DIGITAL', pdf = true }: { via?: 'DIGITAL' | 'PAPER'; pdf?: boolean } = {}
) => ({
	id,
	via,
	signedAt: new Date('2026-12-06T10:00:00Z'),
	version: { title: `Dokument ${id}`, number: 1 },
	pdfFile: pdf ? { key: `key-${id}`, fileName: `Dokument ${id}.pdf` } : null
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

/** The mail `sendByHand` was asked to send last. */
async function sentMail(): Promise<RenderedEmail> {
	const render: () => Promise<RenderedEmail> = sendByHand.mock.calls.at(-1)?.[0].render;
	return render();
}

beforeEach(() => {
	vi.clearAllMocks();
	findLog.mockResolvedValue(undefined);
	sendByHand.mockResolvedValue(undefined);
	readStoredFile.mockImplementation(async (key: string) => new TextEncoder().encode(key));
});

describe('sendDocumentsSignedEmail', () => {
	test('sends the PDFs of every signature, once for the set', async () => {
		findParticipant.mockResolvedValue(participantWith([signature('a'), signature('b')]));
		await sendDocumentsSignedEmail({ participantId: 'p1', origin: 'https://app.test' });

		expect(sendByHand).toHaveBeenCalledWith(
			expect.objectContaining({
				kind: 'DOCUMENTS_SIGNED',
				subjectKey: 'a,b',
				to: 'ada@example.org'
			})
		);
		const mail = await sentMail();
		expect(mail.attachments?.map((file) => file.filename)).toEqual([
			'Dokument a.pdf',
			'Dokument b.pdf'
		]);
		expect(mail.attachments?.[0]?.contentType).toBe('application/pdf');
	});

	test('waits while a PDF is still being rendered', async () => {
		findParticipant.mockResolvedValue(
			participantWith([signature('a'), signature('b', { pdf: false })])
		);
		await sendDocumentsSignedEmail({ participantId: 'p1', origin: undefined });
		expect(sendByHand).not.toHaveBeenCalled();
	});

	test('does not wait for a paper signature, and attaches what there is', async () => {
		findParticipant.mockResolvedValue(
			participantWith([signature('a'), signature('b', { via: 'PAPER', pdf: false })])
		);
		await sendDocumentsSignedEmail({ participantId: 'p1', origin: undefined });
		expect((await sentMail()).attachments?.map((file) => file.filename)).toEqual([
			'Dokument a.pdf'
		]);
	});

	test('sends nothing for a set that was confirmed already', async () => {
		findParticipant.mockResolvedValue(participantWith([signature('a')]));
		findLog.mockResolvedValue({ id: 'log1' });
		await sendDocumentsSignedEmail({ participantId: 'p1', origin: undefined });
		expect(sendByHand).not.toHaveBeenCalled();
	});
});
