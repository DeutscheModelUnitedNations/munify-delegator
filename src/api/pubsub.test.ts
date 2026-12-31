import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$app/env/private', () => ({ REDIS_URL: undefined }));

/** The modules as a process of its own has them. */
async function startProcess() {
	vi.resetModules();
	const { instanceSignals } = await import('./instanceSignals');
	const { announceThrough, userPubsub } = await import('./pubsub');
	const heard = { tableChanged: vi.fn(), writtenOutside: vi.fn() };
	instanceSignals.listen('tableChanged', heard.tableChanged);
	instanceSignals.listen('writtenOutside', heard.writtenOutside);
	return { instanceSignals, announceThrough, userPubsub, heard };
}

describe('pubsub', () => {
	const engine = { changed: vi.fn(), updated: vi.fn() };
	beforeEach(() => vi.clearAllMocks());

	it('announces through rumble where it runs, by id when they are known', async () => {
		const { announceThrough, userPubsub, heard } = await startProcess();
		announceThrough(engine);

		userPubsub.updated('a');
		userPubsub.updated(['b', 'c']);
		userPubsub.created();
		userPubsub.updated();
		userPubsub.removed();

		expect(engine.updated.mock.calls).toEqual([
			['user', ['a']],
			['user', ['b', 'c']]
		]);
		expect(engine.changed).toHaveBeenCalledTimes(3);
		expect(heard.tableChanged).toHaveBeenCalledTimes(5);
		expect(heard.writtenOutside).not.toHaveBeenCalled();
	});

	it('hands the change to the processes with rumble from one without it', async () => {
		const { userPubsub, heard } = await startProcess();
		userPubsub.updated('a');
		userPubsub.created();
		expect(heard.writtenOutside.mock.calls).toEqual([
			[{ table: 'user', ids: ['a'] }],
			[{ table: 'user', ids: undefined }]
		]);
		expect(heard.tableChanged).toHaveBeenCalledTimes(2);
	});

	it('gives rumble what such a process wrote', async () => {
		const { announceThrough, instanceSignals } = await startProcess();
		announceThrough(engine);
		instanceSignals.publish('writtenOutside', { table: 'user', ids: ['a'] });
		instanceSignals.publish('writtenOutside', { table: 'paper' });
		expect(engine.updated).toHaveBeenCalledWith('user', ['a']);
		expect(engine.changed).toHaveBeenCalledWith('paper');
	});
});
