import { describe, expect, test } from 'vitest';
import { fullName } from './fullName';

describe('fullName', () => {
	test('puts the given name first and keeps the case as stored', () => {
		expect(fullName({ givenName: 'Anna-Lena', familyName: 'van der Berg' })).toBe(
			'Anna-Lena van der Berg'
		);
	});
});
