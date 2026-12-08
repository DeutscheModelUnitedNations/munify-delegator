import { describe, expect, it } from 'vitest';
import { birthdayBoundsForAge, getAgeAtConference, ofAgeAtConference } from './ageChecker';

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
