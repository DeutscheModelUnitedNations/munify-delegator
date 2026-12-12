import { describe, expect, test } from 'vitest';
import { delegationRegistrationProgress } from './delegationRegistrationProgress';

describe('delegationRegistrationProgress', () => {
	test('counts a complete application as done', () => {
		expect(
			delegationRegistrationProgress({
				motivation: 'We like debating',
				experience: 'Two conferences',
				members: [{}, {}],
				appliedForRoles: [{}, {}, {}],
				applicationBlockers: []
			})
		).toEqual({
			members: 2,
			roles: 3,
			membersComplete: true,
			preferencesComplete: true,
			textsComplete: true,
			blockersResolved: true
		});
	});

	test('counts what is missing as not done', () => {
		expect(
			delegationRegistrationProgress({
				motivation: '',
				experience: null,
				members: [{}],
				appliedForRoles: [{}, {}],
				applicationBlockers: [{}]
			})
		).toMatchObject({
			membersComplete: false,
			preferencesComplete: false,
			textsComplete: false,
			blockersResolved: false
		});
	});

	// The membership is null for a moment after leaving or deleting the delegation (#817, #818)
	test.each([null, undefined])(
		'does not crash on a membership without delegation (%s)',
		(delegation) => {
			expect(delegationRegistrationProgress(delegation)).toEqual({
				members: 0,
				roles: 0,
				membersComplete: false,
				preferencesComplete: false,
				textsComplete: false,
				blockersResolved: true
			});
		}
	);

	// A result of an older batch can lack a list the stage reads (#819)
	test('does not crash on lists missing from the result', () => {
		expect(
			delegationRegistrationProgress({ members: undefined, appliedForRoles: null })
		).toMatchObject({
			members: 0,
			roles: 0
		});
	});
});
