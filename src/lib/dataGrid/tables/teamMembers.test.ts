import { describe, expect, it } from 'vitest';
import {
	committeeFunctionOf,
	functionKey,
	functionKeysOf,
	TEAM_MEMBERS_COLUMNS,
	teamMembersColumnsOf
} from './teamMembers';

const targets = { committees: [{ id: 'c1' }, { id: 'c2' }], roles: [{ id: 'r1' }] };

describe('function keys', () => {
	it('names each kind of function', () => {
		expect(functionKey({ kind: 'TRUSTED_PERSON' })).toBe('TRUSTED_PERSON');
		expect(functionKey({ kind: 'CHAIR', committeeId: 'c1' })).toBe('CHAIR:c1');
		expect(functionKey({ kind: 'CONSULTANT', committeeId: 'c1' })).toBe('CONSULTANT:c1');
		expect(functionKey({ kind: 'ROLE_SUPPORT', roleId: 'r1' })).toBe('ROLE_SUPPORT:r1');
	});

	it('lists the conference functions in the order of their columns', () => {
		expect(functionKeysOf(targets)).toEqual([
			'TRUSTED_PERSON',
			'CHAIR:c1',
			'CONSULTANT:c1',
			'CHAIR:c2',
			'CONSULTANT:c2',
			'ROLE_SUPPORT:r1'
		]);
	});
});

describe('committeeFunctionOf', () => {
	it('reads chair, consultant, both or nothing', () => {
		const of = (keys: string[]) => committeeFunctionOf({ keys, committeeId: 'c1' });
		expect(of(['CHAIR:c1'])).toBe('CHAIR');
		expect(of(['CONSULTANT:c1'])).toBe('CONSULTANT');
		expect(of(['CONSULTANT:c1', 'CHAIR:c1'])).toBe('CHAIR_CONSULTANT');
		expect(of(['CHAIR:c2', 'TRUSTED_PERSON'])).toBeNull();
	});
});

describe('teamMembersColumnsOf', () => {
	it('keeps the shared columns and adds one per committee and custom role', () => {
		const columns = teamMembersColumnsOf(targets);
		expect(columns.map((column) => column.id)).toEqual([
			...TEAM_MEMBERS_COLUMNS.map((column) => column.id),
			'committee:c1',
			'committee:c2',
			'roleSupport:r1'
		]);
		expect(columns.find((column) => column.id === 'functions')?.options).toEqual(
			functionKeysOf(targets)
		);
		expect(columns.find((column) => column.id === 'committee:c1')).toMatchObject({
			type: 'enum',
			options: ['CHAIR', 'CHAIR_CONSULTANT', 'CONSULTANT']
		});
	});
});
