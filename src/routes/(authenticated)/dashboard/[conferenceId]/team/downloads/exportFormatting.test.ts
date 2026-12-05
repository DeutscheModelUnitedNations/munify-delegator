import { describe, expect, test } from 'vitest';
import {
	compareByFamilyName,
	compareByName,
	formatDocumentsStatus,
	formatRegistrationStatus,
	nonStateActorName,
	registrationStatusColumns,
	sortableName,
	supervisorRow
} from './exportFormatting';

const user = (givenName: string | null, familyName: string | null) => ({ givenName, familyName });

describe('name sorting', () => {
	test('sorts by family name first', () => {
		expect(sortableName(user('Ada', 'Lovelace'))).toBe('Lovelace Ada');
		const people = [{ user: user('B', 'Zeta') }, { user: user('A', 'Alpha') }];
		expect(people.toSorted(compareByName).map((p) => p.user.familyName)).toEqual(['Alpha', 'Zeta']);
		expect(
			[{ user: user('B', null) }, { user: user('A', 'Alpha') }]
				.toSorted(compareByFamilyName)
				.map((p) => p.user.givenName)
		).toEqual(['B', 'A']);
	});
});

describe('formatRegistrationStatus', () => {
	test('is empty when done, P on a problem and X otherwise', () => {
		expect(formatRegistrationStatus('DONE')).toBe('');
		expect(formatRegistrationStatus('PROBLEM')).toBe('P');
		expect(formatRegistrationStatus('PENDING')).toBe('X');
		expect(formatRegistrationStatus(undefined)).toBe('X');
	});
});

describe('formatDocumentsStatus', () => {
	test('is empty when nothing is owed, P on a problem and X otherwise', () => {
		expect(formatDocumentsStatus('COMPLETE')).toBe('');
		expect(formatDocumentsStatus('NOT_REQUIRED')).toBe('');
		expect(formatDocumentsStatus('PROBLEM')).toBe('P');
		expect(formatDocumentsStatus('AWAITING_GUARDIAN')).toBe('X');
		expect(formatDocumentsStatus('IN_REVIEW')).toBe('X');
		expect(formatDocumentsStatus(undefined)).toBe('X');
	});
});

const statuses: NonNullable<Parameters<typeof registrationStatusColumns>[0]['status']> = {
	paymentStatus: 'DONE',
	documentsStatus: 'OPEN'
};

describe('registrationStatusColumns', () => {
	test('lists payment, documents and whether of age', () => {
		expect(registrationStatusColumns({ status: statuses, ofAge: false })).toEqual(['', 'X', 'N']);
		expect(
			registrationStatusColumns({
				status: { paymentStatus: 'PENDING', documentsStatus: 'COMPLETE' },
				ofAge: true
			})
		).toEqual(['X', '', 'Y']);
	});

	test('treats a missing status row as pending', () => {
		expect(registrationStatusColumns({ status: undefined, ofAge: false })).toEqual(['X', 'X', 'N']);
	});
});

describe('supervisorRow', () => {
	test('lists name, statuses and own attendance', () => {
		expect(
			supervisorRow({
				supervisor: { user: user('Ada', 'Lovelace'), plansOwnAttendenceAtConference: true },
				status: statuses
			})
		).toEqual(['Lovelace', 'Ada', '', 'X', 'Y']);
		expect(
			supervisorRow({
				supervisor: { user: user(null, null), plansOwnAttendenceAtConference: false },
				status: undefined
			})
		).toEqual(['', '', 'X', 'X', 'N']);
	});
});

describe('nonStateActorName', () => {
	test('is empty without a non-state actor', () => {
		expect(nonStateActorName({ assignedRole: { name: 'Greenpeace' } })).toBe('Greenpeace');
		expect(nonStateActorName({ assignedRole: null })).toBe('');
		expect(nonStateActorName({})).toBe('');
	});
});
