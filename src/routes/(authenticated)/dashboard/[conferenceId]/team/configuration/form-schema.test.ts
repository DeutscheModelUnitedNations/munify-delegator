import { describe, expect, it } from 'vitest';
import { conferenceSettingsFormSchema, limitArgs } from './form-schema';

describe('limitArgs', () => {
	it('lifts an emptied limit and keeps a set one', () => {
		expect(
			limitArgs({
				maxCollectiveGroupSize: undefined,
				maxGuaranteedSeatsPerForeignSchool: 0,
				maxForeignGuaranteedSeatsPercent: undefined,
				participantMinAge: 15,
				participantMaxAge: null,
				supervisorMinAge: 21
			})
		).toEqual({
			maxCollectiveGroupSize: null,
			maxGuaranteedSeatsPerForeignSchool: 0,
			maxForeignGuaranteedSeatsPercent: null,
			participantMinAge: 15,
			participantMaxAge: null,
			supervisorMinAge: 21
		});
	});
});

describe('conferenceSettingsFormSchema', () => {
	const valid = {
		title: 'MUN-SH',
		language: 'deu',
		applicationDeadline: new Date('2027-01-01'),
		registrationDeadlineGracePeriodMinutes: 0,
		participantMinAge: null,
		participantMaxAge: null,
		supervisorMinAge: null,
		startConference: new Date('2027-03-01'),
		endConference: new Date('2027-03-04'),
		state: 'PRE'
	};
	const issuePaths = (settings: Record<string, unknown>) =>
		conferenceSettingsFormSchema
			.safeParse({ ...valid, ...settings })
			.error?.issues.map((issue) => issue.path.join('.')) ?? [];

	it('accepts settings in order', () => {
		expect(issuePaths({})).toEqual([]);
	});

	it('marks a deadline after the start', () => {
		expect(issuePaths({ applicationDeadline: new Date('2027-03-02') })).toEqual([
			'applicationDeadline'
		]);
	});

	it('marks a start after the end', () => {
		expect(issuePaths({ endConference: new Date('2027-02-01') })).toEqual(['endConference']);
	});

	it('marks an age range out of order', () => {
		expect(issuePaths({ participantMinAge: 18, participantMaxAge: 16 })).toEqual([
			'participantMaxAge'
		]);
	});

	it('takes a foreign IBAN with spaces and refuses a wrong check digit', () => {
		expect(issuePaths({ iban: 'NL91 ABNA 0417 1643 00', bic: 'ABNANL2A' })).toEqual([]);
		expect(issuePaths({ iban: 'DE89370400440532013001' })).toEqual(['iban']);
	});
});
