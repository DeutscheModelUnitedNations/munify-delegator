import { describe, expect, it } from 'vitest';
import { changedSettledFields, settledIdentityFields } from './identityLock';

const stored = {
	givenName: 'Ada',
	familyName: 'Lovelace',
	birthday: new Date('2008-05-04T00:00:00Z')
};

describe('settledIdentityFields', () => {
	it('settles what is filled in', () => {
		expect(settledIdentityFields(stored)).toEqual(['givenName', 'familyName', 'birthday']);
	});

	it('leaves an empty field and an invalid name to the person', () => {
		expect(settledIdentityFields({ givenName: '', familyName: 'x9$', birthday: null })).toEqual([]);
		expect(settledIdentityFields({})).toEqual([]);
	});
});

describe('changedSettledFields', () => {
	it('sees no change in what the profile form sends along', () => {
		const changes = { ...stored, birthday: '2008-05-04' };
		expect(changedSettledFields({ stored, changes })).toEqual([]);
		expect(changedSettledFields({ stored, changes: {} })).toEqual([]);
		expect(
			changedSettledFields({
				stored: { ...stored, givenName: ' Ada  Maria ' },
				changes: { givenName: 'Ada Maria' }
			})
		).toEqual([]);
	});

	it('names the fields that get another value', () => {
		expect(
			changedSettledFields({
				stored,
				changes: { givenName: 'Eve', birthday: new Date('2006-05-04T00:00:00Z') }
			})
		).toEqual(['givenName', 'birthday']);
	});

	it('lets a missing field be filled in', () => {
		expect(
			changedSettledFields({
				stored: { ...stored, birthday: null },
				changes: { birthday: new Date('2008-05-04T00:00:00Z') }
			})
		).toEqual([]);
	});
});
