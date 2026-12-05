import { describe, expect, test } from 'vitest';
import {
	calculateCombinedStatus,
	defaultStatus,
	exportRow,
	formatSupervisorNames,
	type StatusData
} from './participantStatusRows';

const done: StatusData = {
	documentsStatus: 'COMPLETE',
	mediaConsentStatus: 'ALLOWED_ALL',
	paymentStatus: 'DONE',
	didAttend: true
};

describe('formatSupervisorNames', () => {
	test('joins the names and skips nameless supervisors', () => {
		expect(
			formatSupervisorNames([
				{ user: { givenName: 'Ada', familyName: 'Lovelace' } },
				{ user: { givenName: null, familyName: null } },
				{ user: { givenName: null, familyName: 'Turing' } }
			])
		).toBe('Ada Lovelace, Turing');
		expect(formatSupervisorNames([])).toBe('');
	});
});

describe('calculateCombinedStatus', () => {
	test('names what is still open', () => {
		expect(calculateCombinedStatus(done)).toBe('Both not pending');
		expect(calculateCombinedStatus({ ...done, paymentStatus: 'PENDING' })).toBe(
			'Only Payment pending'
		);
		expect(calculateCombinedStatus({ ...done, documentsStatus: 'AWAITING_GUARDIAN' })).toBe(
			'Only Documents pending'
		);
		expect(calculateCombinedStatus({ ...done, documentsStatus: 'NOT_REQUIRED' })).toBe(
			'Both not pending'
		);
		expect(calculateCombinedStatus({ ...defaultStatus, documentsStatus: 'OPEN' })).toBe(
			'Documents and Payment pending'
		);
	});
});

describe('exportRow', () => {
	test('lists identity, role and every status column', () => {
		expect(
			exportRow({
				user: { id: 'u', email: 'a@example.org', givenName: 'Ada', familyName: 'Lovelace' },
				role: { roleType: 'Delegation', roleName: 'Germany', committee: 'GA', supervisors: 'T' },
				status: done
			})
		).toEqual([
			'u',
			'a@example.org',
			'Ada',
			'Lovelace',
			'Delegation',
			'Germany',
			'GA',
			'T',
			'COMPLETE',
			'ALLOWED_ALL',
			'DONE',
			'true',
			'Both not pending'
		]);
	});

	test('leaves missing values empty', () => {
		const row = exportRow({
			user: { id: 'u', email: null, givenName: null, familyName: null },
			role: { roleType: 'Supervisor', roleName: 'Supervisor' },
			status: defaultStatus
		});
		expect(row.slice(0, 8)).toEqual(['u', '', '', '', 'Supervisor', 'Supervisor', '', '']);
		expect(row.at(-2)).toBe('false');
	});
});
