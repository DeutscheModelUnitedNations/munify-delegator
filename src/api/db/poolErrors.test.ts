import { EventEmitter } from 'node:events';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { logger } from '#lib/logger';
import { listenForPoolErrors } from './poolErrors';

function terminated() {
	return new Error('Connection terminated unexpectedly');
}

describe('listenForPoolErrors', () => {
	afterEach(() => vi.restoreAllMocks());

	it('logs an idle connection failing instead of ending the process', () => {
		const pool = new EventEmitter();
		const logged = vi.spyOn(logger, 'error').mockImplementation(() => undefined);
		const failure = terminated();

		expect(() => pool.emit('error', failure)).toThrow(failure);

		listenForPoolErrors({ pool });

		expect(() => pool.emit('error', failure)).not.toThrow();
		expect(logged).toHaveBeenCalledWith('Idle database connections were lost', {
			err: failure,
			quieted: 0
		});
	});

	it('reports a restart cutting every idle connection once, and warns about the rest', () => {
		const pool = new EventEmitter();
		const reported = vi.spyOn(logger, 'error').mockImplementation(() => undefined);
		const warned = vi.spyOn(logger, 'warn').mockImplementation(() => undefined);
		let clock = 0;
		listenForPoolErrors({ pool, quietMs: 1000, now: () => clock });

		for (let i = 0; i < 18; i++) pool.emit('error', terminated());

		expect(reported).toHaveBeenCalledTimes(1);
		expect(warned).toHaveBeenCalledTimes(17);

		clock = 1000;
		const next = Object.assign(new Error('connect ECONNREFUSED'), { code: 'ECONNREFUSED' });
		pool.emit('error', next);

		expect(reported).toHaveBeenCalledTimes(2);
		expect(reported).toHaveBeenLastCalledWith('Idle database connections were lost', {
			err: next,
			quieted: 17
		});
	});

	it('always reports an error that is not a lost connection', () => {
		const pool = new EventEmitter();
		const reported = vi.spyOn(logger, 'error').mockImplementation(() => undefined);
		vi.spyOn(logger, 'warn').mockImplementation(() => undefined);
		listenForPoolErrors({ pool, now: () => 0 });

		pool.emit('error', terminated());
		const odd = new Error('something else');
		pool.emit('error', odd);
		pool.emit('error', odd);

		expect(reported).toHaveBeenCalledTimes(3);
		expect(reported).toHaveBeenLastCalledWith('An idle database connection failed', odd);
	});
});
