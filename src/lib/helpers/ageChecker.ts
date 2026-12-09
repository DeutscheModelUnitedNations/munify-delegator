import dayjs from 'dayjs';

export function getAgeAtConference({
	birthday,
	startConference
}: {
	birthday: Date | string;
	startConference: Date | string;
}) {
	const start = dayjs(startConference);
	const birth = dayjs(birthday);

	if (!start.isValid() || !birth.isValid()) {
		return undefined;
	}

	// Compute age in full years by comparing year/month/day
	let years = start.year() - birth.year();
	if (
		start.month() < birth.month() ||
		(start.month() === birth.month() && start.date() < birth.date())
	) {
		years -= 1;
	}

	return years;
}

/** How old somebody has to be for an account of their own. */
const MIN_ACCOUNT_AGE = 13;

/**
 * The latest birthday an account holder may have: `now` (the current time by default)
 * `MIN_ACCOUNT_AGE` calendar years back, on a leap day the 28th. Computed per call, so a page
 * open over midnight or a long-running server never checks against a day that has passed.
 */
export function youngestAllowedBirthday(now: Date = new Date()) {
	return dayjs(now).subtract(MIN_ACCOUNT_AGE, 'year').toDate();
}

/** The age of majority a conference has unless its team set another (`conference.ageOfMajority`). */
export const DEFAULT_AGE_OF_MAJORITY = 18;
/** The ages of majority a conference may set (`updateConference`). */
export const MIN_AGE_OF_MAJORITY = 14;
export const MAX_AGE_OF_MAJORITY = 21;

/**
 * Whether a person is of age on the conference's first day: at least the conference's age of
 * majority. Without a birthday nobody is: they count as a minor everywhere.
 */
export function ofAgeAtConference({
	startConference,
	dateOfBirth,
	ageOfMajority
}: {
	startConference: Date | string | undefined | null;
	dateOfBirth: Date | string | undefined | null;
	ageOfMajority: number;
}): boolean {
	if (!startConference || !dateOfBirth) {
		return false;
	}

	const ageAtConference = getAgeAtConference({ birthday: dateOfBirth, startConference });
	return ageAtConference !== undefined && ageAtConference >= ageOfMajority;
}

/**
 * The birthdays of people whose age on `startConference` lies within the range, as bounds for a
 * date filter: at least `gte` years old means born on or before that many years earlier, at most
 * `lte` means born after the day `lte + 1` years earlier.
 */
export function birthdayBoundsForAge({
	range,
	startConference
}: {
	range: { gte?: number; lte?: number };
	startConference: Date | string;
}): { lte?: Date; gt?: Date } {
	const start = dayjs(startConference);
	return {
		...(range.gte === undefined ? {} : { lte: start.subtract(range.gte, 'year').toDate() }),
		...(range.lte === undefined ? {} : { gt: start.subtract(range.lte + 1, 'year').toDate() })
	};
}
