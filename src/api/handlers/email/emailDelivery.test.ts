// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('$app/env/private', () => ({
	DATABASE_URL: '',
	DATABASE_POOL_SIZE: 1,
	REDIS_URL: undefined
}));

type LogRow = { id: string; subjectKey: string; status: string };

const { log, sendEmail, fakeDb } = vi.hoisted(() => {
	const log: LogRow[] = [];
	let held: Promise<void> = Promise.resolve();
	const fakeDb = {
		// one transaction at a time once it takes the advisory lock, as Postgres would
		transaction: async <T>(run: (tx: unknown) => Promise<T>) => {
			let release = () => {};
			const tx = {
				execute: async () => {
					const before = held;
					held = new Promise<void>((resolve) => (release = resolve));
					await before;
				},
				query: {
					emailLog: {
						findFirst: async ({ where }: { where: { subjectKey: string } }) =>
							log.find((row) => row.subjectKey === where.subjectKey && row.status !== 'FAILED')
					}
				},
				insert: () => ({
					values: (row: { subjectKey: string; status: string }) => ({
						returning: async () => {
							const inserted = { id: `log${log.length + 1}`, ...row };
							log.push(inserted);
							return [inserted];
						}
					})
				})
			};
			try {
				return await run(tx);
			} finally {
				release();
			}
		},
		update: () => ({
			set: (values: { status: string }) => ({
				where: async () => {
					for (const row of log) if (row.status === 'SENDING') row.status = values.status;
				}
			})
		})
	};
	return { log, sendEmail: vi.fn(), fakeDb };
});

vi.mock('#api/db/db', async () => ({
	db: fakeDb,
	schema: await import('#api/db/schema/index')
}));
vi.mock('#api/pubsub', () => ({
	emailLogPubsub: { created: () => undefined, updated: () => undefined }
}));
vi.mock('./mailTransport', () => ({ mailTransport: { sendEmail } }));

const { sendOnceByHand } = await import('./emailDelivery');

const mail = {
	conferenceId: 'c1',
	kind: 'DOCUMENTS_SIGNED' as const,
	userId: 'u1',
	subjectKey: 'a,b',
	to: 'ada@example.org',
	sentById: null,
	render: async () => ({ subject: 'Unterschrieben', html: '<p>ok</p>', text: 'ok' })
};

beforeEach(() => {
	log.length = 0;
	sendEmail.mockReset();
	sendEmail.mockResolvedValue({ success: true });
});

describe('sendOnceByHand', () => {
	test('sends a mail triggered twice at the same moment once', async () => {
		await Promise.all([sendOnceByHand(mail), sendOnceByHand(mail)]);
		expect(sendEmail).toHaveBeenCalledOnce();
		expect(log.map((row) => row.status)).toEqual(['SENT']);
	});

	test('sends nothing for a subject sent before', async () => {
		await sendOnceByHand(mail);
		await sendOnceByHand(mail);
		expect(sendEmail).toHaveBeenCalledOnce();
	});

	test('sends a failed one again', async () => {
		sendEmail.mockResolvedValueOnce({ success: false, error: 'refused' });
		expect(await sendOnceByHand(mail)).toBe('refused');
		expect(await sendOnceByHand(mail)).toBeUndefined();
		expect(sendEmail).toHaveBeenCalledTimes(2);
		expect(log.map((row) => row.status)).toEqual(['FAILED', 'SENT']);
	});
});
