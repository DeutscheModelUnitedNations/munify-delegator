import { z } from 'zod';
import { m } from '#lib/paraglide/messages';
import type { LetterPlaceholder } from '#lib/helpers/invitationLetterPlaceholders';
import type { LetterKind } from '#lib/helpers/letterKinds';
import { getLocale } from '#lib/paraglide/runtime';

/**
 * The words of a letter (`docs/architecture/invitation-letters.md`), of any kind, from plain facts,
 * in the locale it runs in (`runWithLocale`). `invitationLetterTypst` sets them.
 */

/** Who issues every letter, as the imprint of dmun.de names the association. */
const ORGANISATION = {
	name: 'Deutsche Model United Nations (DMUN) e.V.',
	street: 'Birkenweg 1',
	city: '24235 Laboe'
} as const;

/** The footer of DMUN's letterhead, word for word in every language. */
export const LETTERHEAD_FOOTER = [
	'Deutsche Model United Nations e.V.',
	'Birkenweg 1 | D-24235 Laboe || VR 6921 | AG Stuttgart | USt-IdNr. DE 238582245',
	'Förde Sparkasse || NOLADE21KIE || DE67 2105 0170 1004 8256 40'
] as const;

/**
 * A text the team writes after the people table: about two pages at most. The argument is
 * optional, so a missing one passes.
 */
export const letterBodySchema = z
	.string()
	.max(8000, { error: () => m.invitationLetterTextTooLong() })
	.nullish();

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
	kind: LetterKind;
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
	/**
	 * The team's own text after the people table (the conference's template or what was written
	 * for this letter): paragraphs separated by a blank line, with `{placeholders}`. Generated
	 * from the data without one.
	 */
	body?: string | null;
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
	/** Every row has one cell per header; the role column is only there when somebody has a role */
	table: { headers: string[]; rows: string[][] };
	paragraphs: string[];
	closing: string;
	signerLines: string[];
	verifyCaption: string;
};

/** At most this many committees or roles are named; more read as a list, not a letter. */
const MAX_NAMED = 4;

export const fullName = (person: { givenName: string; familyName: string }) =>
	`${person.givenName.trim()} ${person.familyName.trim()}`.trim();

/**
 * The salutation: Frau/Herr by the stated gender, the full name for everybody else; an exemption
 * request goes to the school's head, whose name the app does not know.
 */
export function salutationOf({
	kind,
	recipient
}: {
	kind: LetterKind;
	recipient: LetterFacts['recipient'];
}) {
	if (kind === 'EXEMPTION_REQUEST') return m.letterPdfSalutationSchoolHead();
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
	if (facts.kind === 'EXEMPTION_REQUEST') {
		const timeZone = facts.conference.timezone;
		const dates = {
			conference,
			start: day({ date: facts.conference.startConference, timeZone }),
			end: day({ date: facts.conference.endConference, timeZone })
		};
		return facts.people.length === 1
			? m.letterPdfExemptionOne(dates)
			: m.letterPdfExemptionMany(dates);
	}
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

/** What the letter asks or says after describing the conference, by its kind. */
function purposeParagraph(facts: LetterFacts) {
	switch (facts.kind) {
		case 'INVITATION':
			return invitationParagraph(facts);
		case 'REGISTRATION_CONFIRMATION':
			return m.letterPdfConfirmationPurpose();
		case 'EXEMPTION_REQUEST':
			return m.letterPdfExemptionValue({ conference: facts.conference.title });
	}
}

/** The paragraphs the letter says after the people table when the team wrote none. */
function generatedParagraphs(facts: LetterFacts) {
	const website = facts.conference.website?.trim();
	return [
		aboutParagraph(facts),
		m.invitationLetterPdfOrganiser({ organisation: ORGANISATION.name }),
		purposeParagraph(facts),
		website ? m.invitationLetterPdfMoreInfo({ website }) : m.invitationLetterPdfQuestions()
	];
}

const SUBJECTS: Record<LetterKind, (args: { conference: string }) => string> = {
	INVITATION: m.invitationLetterPdfSubject,
	REGISTRATION_CONFIRMATION: m.letterPdfSubjectConfirmation,
	EXEMPTION_REQUEST: m.letterPdfSubjectExemption
};

/** The generated text after the people table, as the team edits it: paragraphs by blank lines. */
export const generatedBody = (facts: LetterFacts) => generatedParagraphs(facts).join('\n\n');

/** What each placeholder stands for in this letter; empty where the conference has no value. */
export function placeholderValues(facts: LetterFacts): Record<LetterPlaceholder, string> {
	const { conference } = facts;
	const timeZone = conference.timezone;
	const count = roughCount(facts.offeredSeats);
	return {
		conference: conference.title,
		longTitle: conference.longTitle?.trim() || conference.title,
		place: conference.location?.trim() ?? '',
		start: day({ date: conference.startConference, timeZone }),
		end: day({ date: conference.endConference, timeZone }),
		participants: count === undefined ? '' : String(count),
		minAge: conference.participantMinAge?.toString() ?? '',
		maxAge: conference.participantMaxAge?.toString() ?? '',
		committees: listed(facts.committees),
		roles: listed(facts.customRoles),
		website: conference.website?.trim() ?? '',
		organisation: ORGANISATION.name
	};
}

/**
 * A text the team wrote, filled in: paragraphs split at blank lines, line breaks inside one kept.
 * An unknown placeholder stays as it is written, so a typo shows on the letter rather than
 * vanishing; a paragraph that comes out empty is dropped.
 */
export function fillLetterBody({
	body,
	values
}: {
	body: string;
	values: Record<LetterPlaceholder, string>;
}): string[] {
	const known: Record<string, string | undefined> = values;
	return body
		.split(/\n\s*\n/)
		.map((paragraph) =>
			paragraph
				.replace(/\{(\w+)\}/g, (placeholder, key: string) => known[key] ?? placeholder)
				.trim()
		)
		.filter(Boolean);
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

/**
 * The people with birthday and role. Before the assignment is released nobody may have a role to
 * name; the column would stand empty then and is left out.
 */
function peopleTable(facts: LetterFacts): LetterText['table'] {
	const people = orderedPeople(facts);
	const withRoles = people.some((person) => person.role?.trim());
	return {
		headers: [
			m.invitationLetterPdfName(),
			m.invitationLetterPdfBirthday(),
			...(withRoles ? [m.invitationLetterPdfRole()] : [])
		],
		rows: people.map((person) => [
			fullName(person),
			person.birthday ? birthday(person.birthday) : '',
			...(withRoles ? [person.role ?? ''] : [])
		])
	};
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
		subject: SUBJECTS[facts.kind]({ conference: conference.title }),
		salutation: salutationOf({ kind: facts.kind, recipient: facts.recipient }),
		confirmation: confirmationOf(facts),
		table: peopleTable(facts),
		paragraphs: facts.body?.trim()
			? fillLetterBody({ body: facts.body, values: placeholderValues(facts) })
			: generatedParagraphs(facts),
		closing: m.invitationLetterPdfClosing(),
		signerLines: [signer.name, ...(signer.role ? [signer.role] : [])],
		verifyCaption: m.invitationLetterPdfVerify()
	};
}
