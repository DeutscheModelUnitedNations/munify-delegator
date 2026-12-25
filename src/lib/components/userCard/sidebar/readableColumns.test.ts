import { beforeEach, describe, expect, test, vi } from 'vitest';

const users = vi.hoisted(() => vi.fn());
vi.mock('#lib/api/rumbleClient/client', () => ({ client: { liveQuery: { users } } }));

import { fetchReadableAccount, fetchReadableEmail } from './readableColumns';

/** Non-null, but exposed by every read rule that exposes one of the conditions' columns. */
const NEVER_MASKED = ['createdAt'];

beforeEach(() => users.mockReset().mockResolvedValue([]));

// A masked non-null column fails the whole query, so none may be selected without its condition.
describe.each([
	['fetchReadableEmail', fetchReadableEmail],
	['fetchReadableAccount', fetchReadableAccount]
])('%s', (_name, fetch) => {
	test('asks only for a row that exposes every column it selects', async () => {
		await fetch('person');

		const { __args, ...selected } = users.mock.calls[0][0];
		const { id, ...conditions } = __args.where;
		expect(id).toEqual({ eq: 'person' });
		expect(conditions).toEqual(
			Object.fromEntries(
				Object.keys(selected)
					.filter((column) => !NEVER_MASKED.includes(column))
					.map((column) => [column, { isNotNull: true }])
			)
		);
	});
});
