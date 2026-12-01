import { describe, expect, test } from 'vitest';
import { createPseudonyms } from './pseudonyms';

describe('createPseudonyms', () => {
	const make = () =>
		createPseudonyms({
			ownIds: new Set(['me', 'my-participant']),
			label: (role, number) => `${role} ${number}`
		});

	test('keeps the person’s own ids and empty values', () => {
		const pseudonyms = make();
		expect(pseudonyms.of('me', 'person')).toBe('me');
		expect(pseudonyms.of('my-participant', 'team')).toBe('my-participant');
		expect(pseudonyms.of(null, 'team')).toBeNull();
		expect(pseudonyms.of(undefined, 'team')).toBeUndefined();
	});

	test('numbers other people per role, the same id always the same', () => {
		const pseudonyms = make();
		expect(pseudonyms.of('a', 'reviewer')).toBe('reviewer 1');
		expect(pseudonyms.of('b', 'reviewer')).toBe('reviewer 2');
		expect(pseudonyms.of('c', 'team')).toBe('team 1');
		expect(pseudonyms.of('a', 'reviewer')).toBe('reviewer 1');
		// once named, an id keeps its pseudonym in another role too
		expect(pseudonyms.of('a', 'team')).toBe('reviewer 1');
	});

	test('never lets the id through', () => {
		const pseudonyms = make();
		expect(pseudonyms.of('user-123', 'person')).not.toContain('user-123');
	});
});
