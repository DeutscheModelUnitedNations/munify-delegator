import { strFromU8, unzipSync } from 'fflate';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
	updates: [] as Record<string, unknown>[],
	returning: [] as unknown[],
	/** Answers of `.returning()` in turn, before falling back to `returning` */
	returnings: [] as unknown[][],
	failUpdate: false,
	logWarn: vi.fn(),
	loadExportSubject: vi.fn(),
	collectTables: vi.fn(),
	identityProviderData: vi.fn(),
	compileTypst: vi.fn(),
	storeGeneratedFile: vi.fn(),
	readStoredFile: vi.fn(),
	updated: vi.fn(),
	logError: vi.fn()
}));

/** `db.update(t).set(v).where(c)`, awaitable, with `.returning()` answering `mocks.returning`. */
function updateChain() {
	return {
		set(values: Record<string, unknown>) {
			mocks.updates.push(values);
			if (mocks.failUpdate) throw new Error('database down');
			return {
				where: () =>
					Object.assign(Promise.resolve(), {
						returning: () => Promise.resolve(mocks.returnings.shift() ?? mocks.returning)
					})
			};
		}
	};
}

vi.mock('$app/env/private', () => ({ PRIVACY_POLICY_URL: 'https://example.org/privacy' }));
vi.mock('#api/db/db', async () => ({
	schema: await import('#api/db/schema/index'),
	db: {
		update: () => updateChain(),
		select: () => ({ from: () => ({ where: () => Promise.resolve([]) }) }),
		query: {
			user: { findFirst: () => Promise.resolve({ givenName: 'Erika', familyName: 'Muster' }) },
			conference: { findMany: () => Promise.resolve([{ title: 'MUN-SH 2027' }]) }
		}
	}
}));
vi.mock('#api/pubsub', () => ({ personalDataExportPubsub: { updated: mocks.updated } }));
vi.mock('#api/services/dataExport/subject', () => ({ loadExportSubject: mocks.loadExportSubject }));
vi.mock('#api/services/dataExport/collect', () => ({ collectTables: mocks.collectTables }));
vi.mock('#api/services/dataExport/registry', () => ({ EXPORT_REGISTRY: {} }));
vi.mock('#api/services/dataExport/identityProvider', () => ({
	identityProviderData: mocks.identityProviderData
}));
// the real temporary folder, a stand-in compiler
vi.mock('#api/services/typst', async (importOriginal) => ({
	...(await importOriginal<typeof import('#api/services/typst')>()),
	compileTypst: mocks.compileTypst
}));
vi.mock('../storedFile/storedFileService', () => ({
	storeGeneratedFile: mocks.storeGeneratedFile,
	readStoredFile: mocks.readStoredFile,
	downloadUrlOf: vi.fn()
}));
vi.mock('#lib/logger', () => ({
	logger: { error: mocks.logError, warn: mocks.logWarn, info: vi.fn() }
}));

const { effectiveStatus, runExport } = await import('./personalDataExportService');

beforeEach(() => {
	mocks.updates.length = 0;
	mocks.returning = [{ subjectUserId: 'u1', locale: 'de' }];
	mocks.returnings = [];
	mocks.failUpdate = false;
	vi.clearAllMocks();
	mocks.loadExportSubject.mockResolvedValue({
		userId: 'u1',
		fileIds: [],
		conferenceIds: ['c1'],
		ownIds: new Set(['u1'])
	});
	mocks.collectTables.mockResolvedValue([
		{ table: 'user', title: 'Konto', rows: [{ id: 'u1', givenName: 'Erika' }] }
	]);
	mocks.identityProviderData.mockResolvedValue({ available: false, reason: 'not configured' });
	mocks.compileTypst.mockResolvedValue(Buffer.from('%PDF-1.7'));
	mocks.storeGeneratedFile.mockResolvedValue('archive-file');
});

describe('effectiveStatus', () => {
	const now = new Date('2026-12-01T12:00:00Z');

	test('reads a ready export as expired once its time is up or its file is gone', () => {
		const ready = { status: 'READY' as const, fileId: 'f1', now };
		expect(effectiveStatus({ ...ready, expiresAt: new Date('2026-12-02T00:00:00Z') })).toBe(
			'READY'
		);
		expect(effectiveStatus({ ...ready, expiresAt: new Date('2026-11-30T00:00:00Z') })).toBe(
			'EXPIRED'
		);
		expect(effectiveStatus({ ...ready, fileId: null, expiresAt: null })).toBe('EXPIRED');
	});

	test('leaves every other status as it is', () => {
		for (const status of ['QUEUED', 'RUNNING', 'FAILED', 'EXPIRED'] as const) {
			expect(effectiveStatus({ status, fileId: null, expiresAt: null, now })).toBe(status);
		}
	});
});

describe('runExport', () => {
	test('builds the archive, stores it and marks the export ready for seven days', async () => {
		await runExport('e1');

		expect(mocks.updates[0]).toMatchObject({ status: 'RUNNING' });
		const ready = mocks.updates[1];
		expect(ready).toMatchObject({ status: 'READY', fileId: 'archive-file' });
		const days = (Number(ready.expiresAt) - Number(ready.finishedAt)) / (24 * 60 * 60 * 1000);
		expect(days).toBe(7);

		const [{ bytes, mimeType, userId, purpose }] = mocks.storeGeneratedFile.mock.lastCall ?? [];
		expect({ mimeType, userId, purpose }).toEqual({
			mimeType: 'application/zip',
			userId: 'u1',
			purpose: 'personalDataExport/archive'
		});
		const entries = unzipSync(bytes);
		const data = JSON.parse(strFromU8(entries['data.json']));
		expect(data.database).toEqual({ user: [{ id: 'u1', givenName: 'Erika' }] });
		expect(data.identityProvider).toEqual({ available: false, reason: 'not configured' });
		expect(Object.keys(entries)).toHaveLength(2);

		const [{ source }] = mocks.compileTypst.mock.lastCall ?? [];
		expect(source).toContain('https://example.org/privacy');
		expect(source).toContain('MUN\\-SH 2027');
		expect(mocks.updated).toHaveBeenCalledWith('e1');
	});

	test('records a failure on the export instead of throwing', async () => {
		mocks.loadExportSubject.mockResolvedValue(undefined);
		await expect(runExport('e1')).resolves.toBeUndefined();
		expect(mocks.updates[1]).toMatchObject({
			status: 'FAILED',
			error: 'The account no longer exists'
		});
		expect(mocks.logError).toHaveBeenCalled();
	});

	test('publishes nothing once the export was failed meanwhile', async () => {
		// started, then the outcome finds the export no longer running
		mocks.returnings = [[{ subjectUserId: 'u1', locale: 'de' }], []];
		await runExport('e1');
		expect(mocks.updates[1]).toMatchObject({ status: 'READY' });
		expect(mocks.logWarn).toHaveBeenCalledWith(
			'A data export was failed while it was still being built',
			{ exportId: 'e1' }
		);
	});

	test('never throws, not even when the database refuses the start', async () => {
		mocks.failUpdate = true;
		await expect(runExport('e1')).resolves.toBeUndefined();
		expect(mocks.logError).toHaveBeenCalled();
		expect(mocks.loadExportSubject).not.toHaveBeenCalled();
	});

	test('does nothing for an export that is not waiting', async () => {
		mocks.returning = [];
		await runExport('e1');
		expect(mocks.updates).toHaveLength(1);
		expect(mocks.loadExportSubject).not.toHaveBeenCalled();
	});
});
