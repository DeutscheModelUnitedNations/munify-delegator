import { describe, expect, test } from 'vitest';
import { mayRecordAnyway, scanIssues, type ScanCheckInput } from './scanCheck';

const base: ScanCheckInput = {
	inConference: true,
	paymentStatus: 'DONE',
	documentsStatus: 'COMPLETE',
	alreadyScanned: false
};

describe('scanIssues', () => {
	test('is empty when everything is settled', () => {
		expect(scanIssues(base)).toEqual([]);
	});

	test('lists payment and documents that are not done, pending or problem alike', () => {
		expect(scanIssues({ ...base, paymentStatus: 'PENDING', documentsStatus: 'PROBLEM' })).toEqual([
			'paymentOpen',
			'documentsOpen'
		]);
	});

	test('a person without a status row has the payment pending', () => {
		expect(scanIssues({ ...base, paymentStatus: undefined })).toEqual(['paymentOpen']);
	});

	test.each(['OPEN', 'IN_PROGRESS', 'RESIGN', 'AWAITING_GUARDIAN', 'IN_REVIEW'] as const)(
		'documents that are %s are open',
		(documentsStatus) => {
			expect(scanIssues({ ...base, documentsStatus })).toEqual(['documentsOpen']);
		}
	);

	test('documents nobody has to sign, or none at all, leave nothing open', () => {
		expect(scanIssues({ ...base, documentsStatus: 'NOT_REQUIRED' })).toEqual([]);
		expect(scanIssues({ ...base, documentsStatus: undefined })).toEqual([]);
	});

	test('names people outside the conference first and repeat scans last', () => {
		expect(scanIssues({ ...base, inConference: false, alreadyScanned: true })).toEqual([
			'notInConference',
			'alreadyScanned'
		]);
	});

	test('a team member is only shown, with nothing else to check', () => {
		expect(
			scanIssues({ ...base, inConference: false, isTeamMember: true, paymentStatus: 'PENDING' })
		).toEqual(['teamMember']);
	});

	test('a team member who also takes part is checked like any participant', () => {
		expect(scanIssues({ ...base, isTeamMember: true })).toEqual([]);
	});

	test('a missing survey choice the session expects is an open point', () => {
		const missingSurveyOptions = ['Excursion A', 'Excursion B'];
		expect(scanIssues({ ...base, missingSurveyOptions })).toEqual(['surveyOptionMissing']);
		expect(scanIssues({ ...base, missingSurveyOptions: [] })).toEqual([]);
		// somebody outside the conference has answered nothing anyway
		expect(scanIssues({ ...base, inConference: false, missingSurveyOptions })).toEqual([
			'notInConference'
		]);
	});
});

describe('mayRecordAnyway', () => {
	test('open points about the person can be overridden', () => {
		expect(mayRecordAnyway(['paymentOpen', 'surveyOptionMissing'])).toBe(true);
	});

	test('a repeated scan, a stranger or the team never are', () => {
		expect(mayRecordAnyway(['paymentOpen', 'alreadyScanned'])).toBe(false);
		expect(mayRecordAnyway(['notInConference'])).toBe(false);
		expect(mayRecordAnyway(['teamMember'])).toBe(false);
	});
});
