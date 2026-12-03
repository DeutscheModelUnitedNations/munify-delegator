import { describe, expect, test } from 'vitest';
import { functionsByMember, isProfileComplete, toTeamMemberRow } from './teamMemberRows';

const user = {
	id: 'u1',
	givenName: 'Ada',
	familyName: 'Lovelace',
	email: 'ada@example.org',
	birthday: new Date('2000-01-01'),
	phone: '0123',
	street: 'Street 1',
	zip: '12345',
	city: 'Kiel',
	country: 'DEU',
	gender: 'FEMALE',
	foodPreference: 'VEGAN'
};

describe('isProfileComplete', () => {
	test('needs every field the team is asked for', () => {
		expect(isProfileComplete(user)).toBe(true);
		expect(isProfileComplete({ ...user, street: '  ' })).toBe(false);
		expect(isProfileComplete({ ...user, birthday: null })).toBe(false);
		expect(isProfileComplete({ ...user, gender: undefined })).toBe(false);
	});
});

describe('toTeamMemberRow', () => {
	test('maps a member into a row', () => {
		expect(
			toTeamMemberRow({
				member: { id: 't1', role: 'MEMBER', createdAt: '2026-01-02T00:00:00Z', user }
			})
		).toEqual({
			id: 't1',
			userId: 'u1',
			role: 'MEMBER',
			family_name: 'Lovelace',
			given_name: 'Ada',
			email: 'ada@example.org',
			phone: '0123',
			profileComplete: true,
			joinedAt: new Date('2026-01-02T00:00:00Z'),
			heldFunctions: [],
			functions: []
		});
	});

	test('names the functions a member holds by their keys', () => {
		const functions = [
			{ id: 'f1', kind: 'TRUSTED_PERSON', committeeId: null, roleId: null },
			{ id: 'f2', kind: 'CHAIR', committeeId: 'c1', roleId: null },
			{ id: 'f3', kind: 'ROLE_SUPPORT', committeeId: null, roleId: 'r1' }
		];
		const row = toTeamMemberRow({
			member: { id: 't1', role: 'MEMBER', createdAt: '2026-01-02T00:00:00Z', user },
			functions
		});
		expect(row.functions).toEqual(['TRUSTED_PERSON', 'CHAIR:c1', 'ROLE_SUPPORT:r1']);
		expect(row.heldFunctions).toEqual(functions);
	});
});

describe('functionsByMember', () => {
	test('groups the functions by who holds them', () => {
		const held = functionsByMember([
			{ id: 'f1', teamMemberId: 't1', kind: 'TRUSTED_PERSON' },
			{ id: 'f2', teamMemberId: 't2', kind: 'CHAIR', committeeId: 'c1', roleId: null },
			{ id: 'f3', teamMemberId: 't1', kind: 'ROLE_SUPPORT', roleId: 'r1' }
		]);
		expect(held.get('t1')).toEqual([
			{ id: 'f1', kind: 'TRUSTED_PERSON', committeeId: null, roleId: null },
			{ id: 'f3', kind: 'ROLE_SUPPORT', committeeId: null, roleId: 'r1' }
		]);
		expect(held.get('t2')).toHaveLength(1);
	});
});
