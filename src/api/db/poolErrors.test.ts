import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import { logger } from '#lib/logger';
import { listenForPoolErrors } from './poolErrors';

function terminated() {
	return Object.assign(new Error('terminating connection due to administrator command'), {
		code: '57P01'
	});
}

/** A real pg pool whose connections "connect" without a server. */
function poolWithoutServer() {
	vi.spyOn(pg.Client.prototype, 'connect').mockImplementation((...args: unknown[]) => {
		const [callback] = args;
		if (typeof callback === 'function') queueMicrotask(() => callback());
	});
	vi.spyOn(pg.Client.prototype, 'end').mockImplementation(() => Promise.resolve());
	return new pg.Pool({ max: 2, idleTimeoutMillis: 0 });
}

describe('listenForPoolErrors', () => {
	let warned: ReturnType<typeof vi.spyOn>;
	let reported: ReturnType<typeof vi.spyOn>;

	beforeEach(() => {
		warned = vi.spyOn(logger, 'warn').mockImplementation(() => undefined);
		reported = vi.spyOn(logger, 'error').mockImplementation(() => undefined);
	});
	afterEach(() => vi.restoreAllMocks());

	it('keeps a checked-out connection the database ends from ending the process', async () => {
		const pool = poolWithoutServer();
		const unguarded = await pool.connect();
		expect(() => unguarded.emit('error', terminated())).toThrow();
		unguarded.release(true);

		listenForPoolErrors({ pool });
		const client = await pool.connect();
		const error = terminated();

		expect(() => client.emit('error', error)).not.toThrow();
		expect(warned).toHaveBeenCalledWith('A database connection was lost', {
			err: error,
			checkedOut: true
		});
		expect(reported).not.toHaveBeenCalled();
		client.release(true);
	});

	it('logs an idle connection the database ends once, through the pool', async () => {
		const pool = poolWithoutServer();
		listenForPoolErrors({ pool });
		const client = await pool.connect();
		client.release();
		const error = terminated();

		expect(() => client.emit('error', error)).not.toThrow();
		expect(warned).toHaveBeenCalledTimes(1);
		expect(warned).toHaveBeenCalledWith('A database connection was lost', {
			err: error,
			checkedOut: false
		});
	});

	it('listens once to a connection checked out again', async () => {
		const pool = poolWithoutServer();
		listenForPoolErrors({ pool });
		const first = await pool.connect();
		first.release();
		const again = await pool.connect();
		expect(again).toBe(first);

		again.emit('error', terminated());

		expect(warned).toHaveBeenCalledTimes(1);
		again.release(true);
	});

	it('warns about every connection a restart cuts and reports none', async () => {
		const pool = poolWithoutServer();
		listenForPoolErrors({ pool });
		const clients = await Promise.all([pool.connect(), pool.connect()]);
		for (const client of clients) client.release();

		for (const client of clients) client.emit('error', terminated());

		expect(warned).toHaveBeenCalledTimes(2);
		expect(reported).not.toHaveBeenCalled();
	});

	it('reports a connection error that is not a lost connection', async () => {
		const pool = poolWithoutServer();
		listenForPoolErrors({ pool });
		const client = await pool.connect();
		const odd = new Error('something else');

		client.emit('error', odd);

		expect(reported).toHaveBeenCalledWith('A database connection failed', {
			err: odd,
			checkedOut: true
		});
		client.release(true);
	});
});
