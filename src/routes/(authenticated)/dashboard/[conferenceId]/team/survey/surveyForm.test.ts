import { describe, expect, test } from 'vitest';
import { datetimeLocalToDate } from '#lib/helpers/conferenceTimezoneDate';
import { surveyFields, surveyFormSchema } from './surveyForm';

describe('surveyFormSchema', () => {
	const valid = { title: 't', description: 'd', deadline: '2026-03-12T10:00' };

	test('needs a title, a description and a deadline', () => {
		expect(surveyFormSchema.safeParse(valid).success).toBe(true);
		expect(surveyFormSchema.safeParse({ ...valid, title: '  ' }).success).toBe(false);
		expect(surveyFormSchema.safeParse({ ...valid, description: '' }).success).toBe(false);
		expect(surveyFormSchema.safeParse({ ...valid, deadline: '' }).success).toBe(false);
	});

	test('trims title and description', () => {
		expect(surveyFormSchema.parse({ ...valid, title: ' t ', description: ' d ' })).toEqual(valid);
	});
});

describe('surveyFields', () => {
	test('reads the deadline in the conference timezone', () => {
		expect(
			surveyFields({
				values: { title: 't', description: 'd', deadline: '2026-03-12T10:00' },
				timezone: 'Europe/Berlin'
			})
		).toEqual({
			title: 't',
			description: 'd',
			deadline: datetimeLocalToDate({
				datetimeLocal: '2026-03-12T10:00',
				timezone: 'Europe/Berlin'
			})
		});
	});
});
