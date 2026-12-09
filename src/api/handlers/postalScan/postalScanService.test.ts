import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { StoredReadings } from '#lib/paperScan/intake/rescan';

interface StoredScan {
	id: string;
	readings: StoredReadings;
}

const { state, writes, published, tx, verifyCode, findSheetPage } = vi.hoisted(() => {
	const state: {
		/** The scan of the page kept already. */
		known: StoredScan | undefined;
	} = { known: undefined };
	/** What the transaction wrote, in order. */
	const writes: object[] = [];
	const published: string[] = [];
	const locked = { for: async () => writes.push({ lock: true }) };
	const tx = {
		query: {
			postalScan: {
				findFirst: async () => state.known
			}
		},
		select: () => ({ from: () => ({ where: () => locked }) }),
		insert: () => ({ values: async (insert: object) => writes.push({ insert }) }),
		update: () => ({ set: (set: object) => ({ where: async () => writes.push({ set }) }) }),
		delete: () => ({ where: async () => writes.push({ delete: true }) })
	};
	return { state, writes, published, tx, verifyCode: vi.fn(), findSheetPage: vi.fn() };
});

vi.mock('#api/db/db', async () => ({
	db: {
		transaction: (run: (t: typeof tx) => unknown) => run(tx),
		query: tx.query,
		delete: tx.delete
	},
	schema: await import('#api/db/schema/index')
}));
vi.mock('#api/pubsub', () => ({
	postalScanPubsub: {
		created: () => published.push('created'),
		updated: (id: string) => published.push(`updated ${id}`),
		removed: () => published.push('removed')
	},
	storedFilePubsub: { updated: (id: string) => published.push(id) },
	conferenceParticipantPubsub: { updated: (id: string) => published.push(`participant ${id}`) }
}));
vi.mock('#api/handlers/signedCode/signedCodeService', () => ({ verifyCode }));
vi.mock('#api/handlers/documentSignature/guardianSheetService', () => ({ findSheetPage }));

const { deletePostalScan, importArgsSchema, keepPostalScan, printedPage } =
	await import('./postalScanService');

const refused = { extensions: { code: 'INVALID_INPUT' } };

beforeEach(() => {
	vi.clearAllMocks();
	state.known = undefined;
	writes.length = 0;
	published.length = 0;
});

describe('importArgsSchema', () => {
	const args = (source: string) => ({ source, contentKey: `${'a'.repeat(64)}:1` });

	test.each(['UPLOAD', 'FOLDER', 'CAMERA'])('takes a scan the app brings (%s)', (source) => {
		expect(importArgsSchema.safeParse(args(source)).success).toBe(true);
	});

	test('leaves what scanners deliver to them', () => {
		expect(importArgsSchema.safeParse(args('WEBDAV')).success).toBe(false);
	});
});

describe('printedPage', () => {
	const page = (code?: string | null) =>
		printedPage({ code, contentKey: 'hash:1', conferenceId: 'conference', userId: 'ada' });
	const claims = { kind: 'print', sheetId: 'sheet', document: 0 };
	const sheet = {
		conferenceId: 'conference',
		userId: 'ada',
		sheetId: 'sheet',
		documentId: 'contract',
		guardianCount: 1
	};
	const verified = (claimed: object, found: object | null = {}) => {
		verifyCode.mockResolvedValue({
			valid: true,
			code: 'signed',
			claims: { ...claims, ...claimed }
		});
		findSheetPage.mockResolvedValue(found && { ...sheet, ...found });
	};

	test.each([undefined, null, ''])('goes by the file without a code (%j)', async (code) => {
		expect(await page(code)).toEqual({ pageKey: 'file:hash:1', fields: [] });
		expect(verifyCode).not.toHaveBeenCalled();
	});

	test("goes by the code of a sheet's page, with the fields of its guardians", async () => {
		verified({});
		expect(await page('text')).toEqual({
			pageKey: expect.stringMatching(/^code:[0-9a-f]{64}$/),
			fields: ['sheetGuardian1PlaceDate', 'sheetGuardian1Signature'],
			sheetId: 'sheet',
			documentId: 'contract'
		});
		expect(findSheetPage).toHaveBeenCalledWith({ code: 'signed', sheetId: 'sheet', document: 0 });
	});

	test('refuses the page of a sheet gone', async () => {
		verified({}, null);
		await expect(page('text')).rejects.toMatchObject(refused);
	});

	test('refuses a code that is not genuine', async () => {
		verifyCode.mockResolvedValue({ valid: false, reason: 'forged' });
		await expect(page('text')).rejects.toMatchObject(refused);
	});

	test('refuses a code of another kind', async () => {
		verified({ kind: 'live' });
		await expect(page('text')).rejects.toMatchObject(refused);
	});

	test.each([{ conferenceId: 'other' }, { userId: 'bob' }])(
		"refuses a page of somebody else's sheet (%j)",
		async (found) => {
			verified({}, found);
			await expect(page('text')).rejects.toMatchObject(refused);
		}
	);
});

describe('keepPostalScan', () => {
	const keep = (readings: StoredReadings) =>
		keepPostalScan({
			conferenceParticipantId: 'participant',
			fileId: 'file',
			source: 'WEBDAV',
			page: { pageKey: 'code:1', fields: ['sheetGuardian1Signature'] },
			readings,
			uploadedById: null
		});
	const signed: StoredReadings = [{ field: 'sheetGuardian1Signature', state: 'yes' }];
	const unsigned: StoredReadings = [{ field: 'sheetGuardian1Signature', state: 'no' }];
	/** Every delivery locks the person first and takes the file from its uploader. */
	const taken = [{ lock: true }, { set: { uploadedById: null } }];

	test('stores a new page', async () => {
		expect(await keep(signed)).toBe('stored');
		expect(writes).toEqual([
			...taken,
			{
				insert: {
					conferenceParticipantId: 'participant',
					fileId: 'file',
					source: 'WEBDAV',
					pageKey: 'code:1',
					fields: ['sheetGuardian1Signature'],
					readings: signed,
					uploadedById: null
				}
			},
			// the documents arrived, if nothing did before
			{ set: { postalArrivedAt: expect.anything() } }
		]);
		expect(published).toEqual(['file', 'created', 'participant participant']);
	});

	test('replaces a scan that says less', async () => {
		state.known = { id: 'scan', readings: unsigned };
		expect(await keep(signed)).toBe('replaced');
		expect(writes).toEqual([
			...taken,
			{ set: { fileId: 'file', source: 'WEBDAV', readings: signed, uploadedById: null } }
		]);
		expect(published).toEqual(['file', 'updated scan']);
	});

	test.each([
		{ outcome: 'known', known: signed, readings: signed },
		{ outcome: 'differs', known: signed, readings: unsigned }
	])('leaves the scan kept already ($outcome)', async ({ outcome, known, readings }) => {
		state.known = { id: 'scan', readings: known };
		expect(await keep(readings)).toBe(outcome);
		expect(writes).toEqual(taken);
		expect(published).toEqual(['file']);
	});
});

describe('deletePostalScan', () => {
	test('deletes the scan and tells the lists', async () => {
		await deletePostalScan('scan');
		expect(writes).toEqual([{ delete: true }]);
		expect(published).toEqual(['removed']);
	});
});
