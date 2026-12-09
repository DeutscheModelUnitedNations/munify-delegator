import { beforeAll, describe, expect, test } from 'vitest';
import { overwriteGetLocale } from '#lib/paraglide/runtime';
import { ageTexts } from './ageTexts';

const startConference = new Date('2026-12-05');
const PARENTS = /Eltern|Erziehungsberechtigt|parents|guardians/;

const age = ({
	birthday,
	start = startConference,
	ageOfMajority = 18
}: {
	birthday: Date | null;
	start?: Date | null;
	ageOfMajority?: number;
}) => ageTexts({ birthday, startConference: start, ageOfMajority, conferenceStart: '5.12.2026' });

describe.each(['de', 'en'] as const)('ageTexts (%s)', (locale) => {
	beforeAll(() => overwriteGetLocale(() => locale));

	test('is of age on their 18th birthday on the first day, and names no parents then', () => {
		const texts = age({ birthday: new Date('2008-12-05') });
		expect(texts?.ofAge).toBe(true);
		expect(texts?.text).toContain('18');
		expect(texts?.meaning).not.toMatch(PARENTS);
	});

	test('has the parents of a minor sign', () => {
		const texts = age({ birthday: new Date('2008-12-06') });
		expect(texts?.ofAge).toBe(false);
		expect(texts?.text).toContain('17');
		expect(texts?.meaning).toMatch(PARENTS);
	});

	test("goes by the conference's age of majority", () => {
		expect(age({ birthday: new Date('2008-12-05'), ageOfMajority: 21 })?.ofAge).toBe(false);
		expect(age({ birthday: new Date('2010-12-05'), ageOfMajority: 16 })?.ofAge).toBe(true);
	});

	test('says nothing without a birthday or a start of the conference', () => {
		expect(age({ birthday: null })).toBeUndefined();
		expect(age({ birthday: new Date('1990-01-01'), start: null })).toBeUndefined();
	});
});
