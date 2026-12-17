import { beforeEach, describe, expect, test, vi } from 'vitest';
import { lt } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from '#api/db/schema/index';
import { relations } from '#api/db/relations';

/**
 * The job runs against the real query builders over a stand-in for the Postgres client: it answers
 * each statement from `respond` and, like Postgres, refuses a statement naming a table that no
 * FROM clause makes visible under that name. That is how the job broke in production: a condition
 * naming `"stored_file"` inside a relational query, which calls the table `"d0"`.
 */
type Statement = { text: string; params: unknown[] };
const statements: Statement[] = [];
let respond: (statement: Statement) => unknown[][] = () => [];

function assertTablesVisible(text: string) {
	const visible = new Set<string>();
	for (const [, table, alias] of text.matchAll(
		/\b(?:from|join|update)\s+"(\w+)"(?:\s+as\s+"(\w+)")?/gi
	)) {
		visible.add(alias ?? table);
	}
	for (const [, table] of text.matchAll(/"(\w+)"\."\w+"/g)) {
		if (!visible.has(table)) {
			throw new Error(`invalid reference to FROM-clause entry for table "${table}"`);
		}
	}
}

const client = {
	async query(config: { text: string; rowMode?: string }, params: unknown[] = []) {
		const statement = { text: config.text, params };
		assertTablesVisible(statement.text);
		statements.push(statement);
		return { rows: respond(statement) };
	}
};

const db = drizzle({ client: client as never, relations });

vi.mock('./db', () => ({ db, schema }));
vi.mock('./config', () => ({ storageConfig: () => ({}) }));
vi.mock('#lib/logger', () => ({ logger: { info: vi.fn() } }));

const storage = { delete: vi.fn(async (_keys: string[]) => {}), list: vi.fn() };
vi.mock('#api/handlers/storedFile/storageClient', () => ({ createStorage: () => storage }));

const { runFileCleanup } = await import('./fileCleanup');

const now = new Date('2026-11-30T00:00:00Z');
const old = new Date('2026-11-01T00:00:00Z');

beforeEach(() => {
	statements.length = 0;
	storage.delete.mockClear();
	storage.list.mockResolvedValue([
		{ key: 'still-known', lastModified: old },
		{ key: 'stray', lastModified: old },
		{ key: 'stray-but-fresh', lastModified: now }
	]);
});

describe('runFileCleanup', () => {
	test('deletes the unused files a page at a time, then the orphaned objects', async () => {
		respond = ({ text }) => {
			if (/^select "id" from "stored_file" .* for update$/s.test(text)) {
				// the first page holds two candidates, the second none
				return text.includes('"stored_file"."id" >') ? [] : [['unused'], ['claimed-meanwhile']];
			}
			// asked again after locking: one of them got a reference in between
			if (text.startsWith('select "id", "key" from "stored_file"'))
				return [['unused', 'unused-key']];
			if (text.startsWith('select "key" from "stored_file"')) return [['still-known']];
			return [];
		};

		await expect(runFileCleanup({ now })).resolves.toEqual({
			expiredExports: 0,
			expiredScans: 0,
			files: 1,
			orphans: 1
		});

		expect(storage.delete.mock.calls).toEqual([[['unused-key']], [['stray']]]);
		const deletes = statements.filter(({ text }) => text.startsWith('delete from "stored_file"'));
		expect(deletes).toHaveLength(1);
		expect(deletes[0].params).toEqual(['unused']);
		// the unused check is asked of the locked rows too, not just their ids
		const recheck = statements.find(({ text }) => text.startsWith('select "id", "key"'));
		expect(recheck?.text).toContain('not exists');
	});

	test('leaves the rows when the bucket refuses to delete their objects', async () => {
		respond = ({ text }) => {
			if (/ for update$/.test(text)) return [['unused']];
			if (text.startsWith('select "id", "key" from "stored_file"'))
				return [['unused', 'unused-key']];
			return [];
		};
		storage.delete.mockRejectedValueOnce(new Error('bucket down'));

		await expect(runFileCleanup({ now })).rejects.toThrow('bucket down');
		const texts = statements.map(({ text }) => text);
		expect(texts.some((text) => text.startsWith('delete from "stored_file"'))).toBe(false);
		expect(texts).toContain('rollback');
	});

	test('only counts on a dry run', async () => {
		respond = ({ text }) => (text.startsWith('select count(*)') ? [[2]] : []);

		const result = await runFileCleanup({ now, dryRun: true });

		expect(result).toEqual({ expiredExports: 2, expiredScans: 2, files: 2, orphans: 2 });
		expect(storage.delete).not.toHaveBeenCalled();
		expect(statements.some(({ text }) => text.startsWith('delete'))).toBe(false);
	});
});

describe('expiring data exports', () => {
	test('lets go of the archives of exports whose time is up, before collecting unused files', async () => {
		respond = ({ text }) =>
			text.startsWith('update "personal_data_export"') ? [['e1'], ['e2']] : [];

		const result = await runFileCleanup({ now });

		expect(result.expiredExports).toBe(2);
		const index = statements.findIndex(({ text }) =>
			text.startsWith('update "personal_data_export"')
		);
		const expire = statements[index];
		expect(expire.text).toContain('"file_id" = $');
		expect(expire.params).toEqual(expect.arrayContaining(['EXPIRED', null, 'READY']));
		// the files go in the same run: the collection of unused files comes after
		const collect = statements.findIndex(({ text }) => / for update$/.test(text));
		expect(collect).toBeGreaterThan(index);
	});
});

describe('expiring unassigned scans', () => {
	test('removes the pages that waited 30 days, before collecting unused files', async () => {
		respond = ({ text }) => (text.startsWith('delete from "unassigned_scan"') ? [['s1']] : []);

		const result = await runFileCleanup({ now });

		expect(result.expiredScans).toBe(1);
		const index = statements.findIndex(({ text }) =>
			text.startsWith('delete from "unassigned_scan"')
		);
		expect(statements[index].text).toContain('"created_at" <= $');
		expect(statements[index].params).toEqual(['2026-10-31T00:00:00.000Z']);
		const collect = statements.findIndex(({ text }) => / for update$/.test(text));
		expect(collect).toBeGreaterThan(index);
	});
});

describe('the stand-in client', () => {
	test('refuses a table name the relational API aliased away, as Postgres does', async () => {
		await expect(
			db.query.storedFile.findMany({
				columns: { id: true },
				where: { RAW: lt(schema.storedFile.createdAt, now) }
			})
		).rejects.toMatchObject({
			cause: { message: 'invalid reference to FROM-clause entry for table "stored_file"' }
		});
	});
});
