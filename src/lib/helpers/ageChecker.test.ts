import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	birthdayBoundsForAge,
	getAgeAtConference,
	ofAgeAtConference,
	youngestAllowedBirthday
} from './ageChecker';

const startConference = new Date('2027-03-04T12:00:00Z');

describe('getAgeAtConference', () => {
	it('counts full years on the first conference day', () => {
		expect(getAgeAtConference({ birthday: new Date('2009-03-04'), startConference })).toBe(18);
		expect(getAgeAtConference({ birthday: new Date('2009-03-05'), startConference })).toBe(17);
	});
});

describe('ofAgeAtConference', () => {
	it("goes by the conference's age of majority, the birthday on the first day included", () => {
		const of = (birthday: string, ageOfMajority: number) =>
			ofAgeAtConference({ startConference, dateOfBirth: new Date(birthday), ageOfMajority });
		expect(of('2009-03-04', 18)).toBe(true);
		expect(of('2009-03-05', 18)).toBe(false);
		expect(of('2009-03-04', 21)).toBe(false);
		expect(of('2011-03-04', 16)).toBe(true);
	});

	it('takes nobody without a birthday or a start for of age', () => {
		expect(ofAgeAtConference({ startConference, dateOfBirth: null, ageOfMajority: 18 })).toBe(
			false
		);
		expect(
			ofAgeAtConference({
				startConference: undefined,
				dateOfBirth: new Date('1990-01-01'),
				ageOfMajority: 18
			})
		).toBe(false);
	});
});

describe('birthdayBoundsForAge', () => {
	it('bounds the birthdays of an age range', () => {
		const { lte, gt } = birthdayBoundsForAge({ range: { gte: 18, lte: 20 }, startConference });
		expect(lte?.getUTCFullYear()).toBe(2009);
		expect(gt?.getUTCFullYear()).toBe(2006);
	});
});

describe('youngestAllowedBirthday', () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it('is the same calendar day 13 years back', () => {
		const youngest = youngestAllowedBirthday(new Date(2026, 11, 8, 14, 30));
		expect([youngest.getFullYear(), youngest.getMonth(), youngest.getDate()]).toEqual([
			2013, 11, 8
		]);
	});

	it('lets somebody turning 13 today in, and not a day younger', () => {
		const now = new Date(2026, 11, 8, 14, 30);
		expect(new Date(2013, 11, 8) <= youngestAllowedBirthday(now)).toBe(true);
		expect(new Date(2013, 11, 9) <= youngestAllowedBirthday(now)).toBe(false);
	});

	it('moves a leap day to the 28th of February', () => {
		const youngest = youngestAllowedBirthday(new Date(2028, 1, 29, 12));
		expect([youngest.getFullYear(), youngest.getMonth(), youngest.getDate()]).toEqual([
			2015, 1, 28
		]);
	});

	it('is computed when asked, not once', () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date(2026, 11, 8, 12));
		const before = youngestAllowedBirthday();
		vi.setSystemTime(new Date(2026, 11, 9, 12));
		expect(youngestAllowedBirthday().getTime() - before.getTime()).toBe(24 * 60 * 60 * 1000);
	});
});
