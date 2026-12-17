import { m } from '#lib/paraglide/messages';
import { getLocale } from '#lib/paraglide/runtime';

/**
 * The words of an invitation letter (`docs/architecture/invitation-letters.md`), from plain facts,
 * in the locale it runs in (`runWithLocale`). `invitationLetterTypst` sets them.
 */

/** Who issues every letter, as the imprint of dmun.de names the association. */
const ORGANISATION = {
	name: 'Deutsche Model United Nations (DMUN) e.V.',
	street: 'Birkenweg 1',
	city: '24235 Laboe'
} as const;

export type LetterGender = 'MALE' | 'FEMALE' | 'DIVERSE' | 'NO_STATEMENT' | null;

export type LetterPerson = {
	userId: string;
	givenName: string;
	familyName: string;
	/** A calendar day, UTC midnight */
	birthday: Date | null;
	/** What they do at the conference, already worded; null while it is not known or released */
	role: string | null;
};

export type LetterFacts = {
	conference: {
		title: string;
		longTitle: string | null;
		location: string | null;
		website: string | null;
		startConference: Date;
		endConference: Date;
		timezone: string;
		participantMinAge: number | null;
		participantMaxAge: number | null;
	};
	/** Every seat on offer (`countOfferedSeats`) */
	offeredSeats: number;
	committees: string[];
	/** The names of the conference's custom roles (press, court, …) */
	customRoles: string[];
	recipient: {
		userId: string;
		givenName: string;
		familyName: string;
		gender: LetterGender;
		addressLines: string[];
	};
	/** Everyone the letter names, the recipient among them when they take part themselves */
	people: LetterPerson[];
	signer: { name: string; role: string | null; email: string };
	today: Date;
};

export type LetterText = {
	returnLine: string;
	addressLines: string[];
	/** The sender column, its first line the conference */
	senderLines: string[];
	placeDate: string;
	subject: string;
	salutation: string;
	confirmation: string;
	table: { headers: [string, string, string]; rows: [string, string, string][] };
	paragraphs: string[];
	closing: string;
	signerLines: string[];
	verifyCaption: string;
	footer: string;
};

/** At most this many committees or roles are named; more read as a list, not a letter. */
const MAX_NAMED = 4;

export const fullName = (person: { givenName: string; familyName: string }) =>
	`${person.givenName.trim()} ${person.familyName.trim()}`.trim();

/** The salutation: Frau/Herr by the stated gender, the full name for everybody else. */
export function salutationOf(recipient: LetterFacts['recipient']) {
	const familyName = recipient.familyName.trim();
	if (recipient.gender === 'FEMALE') return m.invitationLetterPdfSalutationFemale({ familyName });
	if (recipient.gender === 'MALE') return m.invitationLetterPdfSalutationMale({ familyName });
	return m.invitationLetterPdfSalutationNeutral({ name: fullName(recipient) });
}

/**
 * The participant count the letter names: rounded down to tens, since seats are still planned and
 * "about 320" reads like a letter; undefined for so few that a number would say nothing.
 */
export function roughCount(seats: number): number | undefined {
	if (seats < 10) return undefined;
	return seats < 30 ? seats : Math.floor(seats / 10) * 10;
}

const listed = (names: readonly string[]) =>
	new Intl.ListFormat(getLocale(), { style: 'long', type: 'conjunction' }).format(names);

const day = ({ date, timeZone }: { date: Date; timeZone: string }) =>
	date.toLocaleDateString(getLocale(), { dateStyle: 'long', timeZone });

/** A birthday is a calendar day kept at UTC midnight, so it is read in UTC. */
const birthday = (date: Date) =>
	date.toLocaleDateString(getLocale(), { dateStyle: 'medium', timeZone: 'UTC' });

function confirmationOf(facts: LetterFacts) {
	const conference = facts.conference.title;
	const includesRecipient = facts.people.some((person) => person.userId === facts.recipient.userId);
	if (!includesRecipient) return m.invitationLetterPdfConfirmOthers({ conference });
	return facts.people.length === 1
		? m.invitationLetterPdfConfirmSelf({ conference })
		: m.invitationLetterPdfConfirmSelfAndOthers({ conference });
}

function participantsSentence(facts: LetterFacts) {
	const count = roughCount(facts.offeredSeats);
	if (count === undefined) return m.invitationLetterPdfParticipantsNoCount();
	const { participantMinAge: min, participantMaxAge: max } = facts.conference;
	return min && max
		? m.invitationLetterPdfParticipantsAged({ count, min, max })
		: m.invitationLetterPdfParticipants({ count });
}

/** The few names to mention of a list, and whether there are more. */
const someOf = (names: readonly string[]) => ({
	names: names.slice(0, MAX_NAMED),
	more: names.length > MAX_NAMED
});

/** The paragraph about the conference, generated from its data. */
function aboutParagraph(facts: LetterFacts) {
	const { conference } = facts;
	const timeZone = conference.timezone;
	const dates = {
		conference: conference.longTitle?.trim() || conference.title,
		start: day({ date: conference.startConference, timeZone }),
		end: day({ date: conference.endConference, timeZone })
	};
	const place = conference.location?.trim();
	const sentences = [
		place ? m.invitationLetterPdfAboutAt({ ...dates, place }) : m.invitationLetterPdfAbout(dates),
		participantsSentence(facts)
	];
	if (facts.committees.length > 0) {
		const { names, more } = someOf(facts.committees);
		const committees = listed(names);
		sentences.push(
			more
				? m.invitationLetterPdfCommitteesAmong({ committees })
				: m.invitationLetterPdfCommittees({ committees })
		);
	}
	if (facts.customRoles.length > 0) {
		sentences.push(
			m.invitationLetterPdfCustomRoles({ roles: listed(someOf(facts.customRoles).names) })
		);
	}
	return sentences.join(' ');
}

function invitationParagraph(facts: LetterFacts) {
	const place = facts.conference.location?.trim();
	const includesRecipient = facts.people.some((person) => person.userId === facts.recipient.userId);
	if (includesRecipient) {
		return place ? m.invitationLetterPdfInviteYouTo({ place }) : m.invitationLetterPdfInviteYou();
	}
	return place
		? m.invitationLetterPdfInvitePeopleTo({ place })
		: m.invitationLetterPdfInvitePeople();
}

/** The recipient first, then everybody else by family name. */
function orderedPeople(facts: LetterFacts) {
	const collator = new Intl.Collator(getLocale());
	return [...facts.people].sort((a, b) => {
		if (a.userId === facts.recipient.userId) return -1;
		if (b.userId === facts.recipient.userId) return 1;
		return (
			collator.compare(a.familyName, b.familyName) || collator.compare(a.givenName, b.givenName)
		);
	});
}

/** Everything the letter says, worded in the current locale. */
export function letterText(facts: LetterFacts): LetterText {
	const { conference, signer } = facts;
	const website = conference.website?.trim();
	const place = conference.location?.trim();
	const today = day({ date: facts.today, timeZone: conference.timezone });

	return {
		returnLine: [ORGANISATION.name, ORGANISATION.street, ORGANISATION.city].join(' · '),
		addressLines: facts.recipient.addressLines,
		senderLines: [
			conference.title,
			signer.name,
			...(signer.role ? [signer.role] : []),
			'',
			ORGANISATION.name,
			ORGANISATION.street,
			ORGANISATION.city,
			'',
			signer.email,
			...(website ? [website] : [])
		],
		placeDate: place ? m.invitationLetterPdfPlaceDate({ place, date: today }) : today,
		subject: m.invitationLetterPdfSubject({ conference: conference.title }),
		salutation: salutationOf(facts.recipient),
		confirmation: confirmationOf(facts),
		table: {
			headers: [
				m.invitationLetterPdfName(),
				m.invitationLetterPdfBirthday(),
				m.invitationLetterPdfRole()
			],
			rows: orderedPeople(facts).map((person) => [
				fullName(person),
				person.birthday ? birthday(person.birthday) : '',
				person.role ?? ''
			])
		},
		paragraphs: [
			aboutParagraph(facts),
			m.invitationLetterPdfOrganiser({ organisation: ORGANISATION.name }),
			invitationParagraph(facts),
			website ? m.invitationLetterPdfMoreInfo({ website }) : m.invitationLetterPdfQuestions()
		],
		closing: m.invitationLetterPdfClosing(),
		signerLines: [signer.name, ...(signer.role ? [signer.role] : [])],
		verifyCaption: m.invitationLetterPdfVerify(),
		footer: m.invitationLetterPdfFooter({
			conference: conference.longTitle?.trim() || conference.title,
			organisation: ORGANISATION.name
		})
	};
}
