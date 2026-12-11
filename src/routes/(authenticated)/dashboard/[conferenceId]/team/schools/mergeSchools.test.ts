import { describe, expect, it, vi } from 'vitest';

const mutate = vi.hoisted(() => ({ mergeSchools: vi.fn(), updateSchool: vi.fn() }));
vi.mock('#lib/api/rumbleClient/client', () => ({ client: { mutate } }));
vi.mock('svelte-sonner', () => ({ toast: { success: vi.fn() } }));

const { mergeSchools, mergeTargetOf } = await import('./mergeSchools');

const school = (id: string, participantsOverall: number) => ({ id, participantsOverall });

describe('mergeTargetOf', () => {
	it('keeps the school most people named overall', () => {
		expect(mergeTargetOf([school('a', 2), school('b', 9), school('c', 4)])?.id).toBe('b');
	});

	it('has no target without a selection', () => {
		expect(mergeTargetOf([])).toBeUndefined();
	});
});

describe('mergeSchools', () => {
	it('merges the other schools into the target, never the target into itself', async () => {
		mutate.mergeSchools.mockResolvedValueOnce({ id: 'a' });
		await expect(
			mergeSchools({ targetId: 'a', sourceIds: ['a', 'b'], name: 'School' })
		).resolves.toBe(true);
		expect(mutate.mergeSchools).toHaveBeenCalledWith({
			__args: { targetId: 'a', sourceIds: ['b'], name: 'School' },
			id: true
		});
	});

	it('renames a school selected alone', async () => {
		mutate.updateSchool.mockResolvedValueOnce({ id: 'a' });
		await mergeSchools({ targetId: 'a', sourceIds: ['a'], name: 'New name' });
		expect(mutate.updateSchool).toHaveBeenCalledWith({
			__args: { id: 'a', name: 'New name' },
			id: true
		});
	});

	it('answers false when the API refuses', async () => {
		mutate.mergeSchools.mockRejectedValueOnce(new Error('forbidden'));
		await expect(mergeSchools({ targetId: 'a', sourceIds: ['b'] })).resolves.toBe(false);
	});
});
