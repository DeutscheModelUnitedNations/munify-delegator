import { beforeEach, describe, expect, test, vi } from 'vitest';

const query = vi.hoisted(() => vi.fn());
const release = vi.hoisted(() => vi.fn());
const convertAllConferences = vi.hoisted(() => vi.fn());

vi.mock('#api/db/db', () => ({
	db: { $client: { connect: async () => ({ query, release }) } }
}));
vi.mock('./documentConversion', () => ({ convertAllConferences }));
vi.mock('#api/services/shutdown', () => ({ isShuttingDown: () => false }));

/** A fresh module each time: it starts once per process. */
async function start() {
	vi.resetModules();
	const { startDocumentConversion } = await import('./conversionOnStart');
	return startDocumentConversion;
}

const statements = () => query.mock.calls.map(([statement]) => statement);

describe('startDocumentConversion', () => {
	beforeEach(() => {
		query.mockReset().mockResolvedValue({ rows: [] });
		release.mockReset();
		convertAllConferences.mockReset().mockResolvedValue(2);
	});

	test('converts under the lock, then lets the lock and the connection go', async () => {
		(await start())();
		await vi.waitFor(() => expect(release).toHaveBeenCalled());
		expect(statements()).toEqual(['select pg_advisory_lock($1)', 'select pg_advisory_unlock($1)']);
		expect(convertAllConferences).toHaveBeenCalledOnce();
	});

	test('starts once however often it is called', async () => {
		const startConversion = await start();
		startConversion();
		startConversion();
		await vi.waitFor(() => expect(release).toHaveBeenCalled());
		expect(convertAllConferences).toHaveBeenCalledOnce();
	});

	test('a failed conversion is reported, and the lock still let go', async () => {
		convertAllConferences.mockRejectedValue(new Error('down'));
		const startConversion = await start();
		// the logger the freshly loaded module uses
		const { logger } = await import('#lib/logger');
		const error = vi.spyOn(logger, 'error').mockImplementation(() => {});
		startConversion();
		await vi.waitFor(() => expect(error).toHaveBeenCalled());
		expect(statements()).toContain('select pg_advisory_unlock($1)');
		expect(release).toHaveBeenCalled();
		error.mockRestore();
	});
});
