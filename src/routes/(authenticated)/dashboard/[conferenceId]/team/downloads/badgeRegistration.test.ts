import { describe, expect, test } from 'vitest';
import { registrationComplete, selectBadges } from './badgeRegistration';

const startConference = new Date('2027-03-01');
const adult = new Date('2000-01-01');
const minor = new Date('2010-01-01');
const done = {
	paymentStatus: 'DONE',
	termsAndConditions: 'DONE',
	guardianConsent: 'DONE',
	mediaConsent: 'DONE',
	mediaConsentStatus: 'ALLOWED_ALL'
} as const;

const complete = (args: Partial<Parameters<typeof registrationComplete>[0]>) =>
	registrationComplete({ status: done, birthday: adult, startConference, ...args });

describe('registrationComplete', () => {
	test('is complete once the fee and every paper are settled', () => {
		expect(complete({})).toBe(true);
		expect(complete({ birthday: minor })).toBe(true);
	});

	test.each([
		['paymentStatus', 'PENDING'],
		['paymentStatus', 'NEEDS_HUMAN_REVIEW'],
		['termsAndConditions', 'PENDING'],
		['termsAndConditions', 'PROBLEM'],
		['mediaConsent', 'PENDING']
	] as const)('is incomplete with %s %s', (key, value) => {
		expect(complete({ status: { ...done, [key]: value } })).toBe(false);
	});

	test('is incomplete without a status row', () => {
		expect(complete({ status: undefined })).toBe(false);
	});

	test("asks for the guardian's consent of minors only", () => {
		const status = { ...done, guardianConsent: 'PENDING' } as const;
		expect(complete({ status, birthday: minor })).toBe(false);
		expect(complete({ status, birthday: adult })).toBe(true);
	});

	test('asks supervisors only while they attend, and never for a guardian', () => {
		const noConsent = { ...done, guardianConsent: 'PENDING' } as const;
		const attending = { plansOwnAttendenceAtConference: true };
		const remote = { plansOwnAttendenceAtConference: false };
		expect(complete({ status: noConsent, birthday: null, supervisor: attending })).toBe(true);
		expect(complete({ status: undefined, supervisor: attending })).toBe(false);
		expect(complete({ status: undefined, supervisor: remote })).toBe(true);
	});
});

describe('selectBadges', () => {
	const rows = [
		{ id: 'a', complete: true },
		{ id: 'b', complete: false }
	];
	const ids = (selection: Parameters<typeof selectBadges>[0]['selection']) =>
		selectBadges({ rows, selection }).map((row) => row.id);

	test('splits everybody into complete and incomplete, losing nobody', () => {
		expect(ids('all')).toEqual(['a', 'b']);
		expect(ids('complete')).toEqual(['a']);
		expect(ids('incomplete')).toEqual(['b']);
	});
});
