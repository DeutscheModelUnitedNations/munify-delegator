import { m } from '#lib/paraglide/messages';
import { getAgeAtConference, ofAgeAtConference } from './ageChecker';

/** What the documents flow says about a person's age at the conference (its `ageOfMajority`). */
export type AgeTexts = { ofAge: boolean; text: string; meaning: string; summary: string };

/**
 * What the documents flow says about a person's age at the conference, as plain text; `undefined`
 * where the birthday or the start of the conference is not known.
 */
export function ageTexts({
	birthday,
	startConference,
	ageOfMajority,
	conferenceStart
}: {
	birthday: Date | null | undefined;
	startConference: Date | null | undefined;
	ageOfMajority: number;
	/** The start of the conference as it is written. */
	conferenceStart: string;
}): AgeTexts | undefined {
	if (!birthday || !startConference) return undefined;
	const age = getAgeAtConference({ birthday, startConference });
	if (age === undefined) return undefined;
	if (ofAgeAtConference({ startConference, dateOfBirth: birthday, ageOfMajority })) {
		return {
			ofAge: true,
			text: m.postalRegistrationAgeOfAge({ conferenceStart, age }),
			meaning: m.postalRegistrationAgeOfAgeMeaning(),
			summary: m.postalRegistrationAgeOfAgeSummary()
		};
	}
	return {
		ofAge: false,
		text: m.postalRegistrationAgeMinor({ conferenceStart, age }),
		meaning: m.postalRegistrationAgeMinorMeaning(),
		summary: m.postalRegistrationAgeMinorSummary()
	};
}
