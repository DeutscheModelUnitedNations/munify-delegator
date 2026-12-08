import { afterEach, describe, expect, it, vi } from 'vitest';
import { userUpdateSchema } from './userForm';

describe('the birthday check', () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it('takes somebody turning 13 today and refuses a day younger', () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date(2026, 11, 8, 12));
		expect(userUpdateSchema.safeParse({ birthday: new Date(2013, 11, 8) }).success).toBe(true);
		expect(userUpdateSchema.safeParse({ birthday: new Date(2013, 11, 9) }).success).toBe(false);
	});

	it('moves on with the day, not frozen when the schema was built', () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date(2026, 11, 8, 12));
		expect(userUpdateSchema.safeParse({ birthday: new Date(2013, 11, 9) }).success).toBe(false);
		vi.setSystemTime(new Date(2026, 11, 9, 12));
		expect(userUpdateSchema.safeParse({ birthday: new Date(2013, 11, 9) }).success).toBe(true);
	});
});
