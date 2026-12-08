import type { DocumentPlaceholderValues } from './fingerprint';
import { formatMoney } from '#lib/helpers/paymentFormat';

/**
 * What the placeholders of a document print for one person (`docs/plans/digital-documents.md`,
 * "Content model"). Documents are German texts, so values are formatted the German way whatever
 * the reader's language; dates in the conference's time zone. A value that is not known prints
 * empty, which the participant flow's details check asks to fix before signing.
 */

type Text = string | null | undefined;

export type PlaceholderSources = {
	user: {
		givenName: Text;
		familyName: Text;
		birthday: Date | null | undefined;
		street: Text;
		apartment: Text;
		zip: Text;
		city: Text;
		country: Text;
	};
	conference: {
		title: string;
		longTitle?: Text;
		startConference: Date;
		endConference: Date;
		timezone: string;
		feeAmount: number | null | undefined;
		currency: Text;
		bankAccountHolder: Text;
		bankName: Text;
		iban: Text;
		bic: Text;
		postalName: Text;
		postalStreet: Text;
		postalApartment: Text;
		postalZip: Text;
		postalCity: Text;
		postalCountry: Text;
	};
};

const joined = (parts: readonly Text[], separator: string) =>
	parts
		.map((part) => part?.trim())
		.filter(Boolean)
		.join(separator);

function day({ date, timeZone }: { date: Date | null | undefined; timeZone?: string }) {
	if (!date) return '';
	return new Intl.DateTimeFormat('de-DE', {
		day: '2-digit',
		month: '2-digit',
		year: 'numeric',
		timeZone
	}).format(date);
}

/** An address on one line: street and apartment, zip and city, country; empty parts left out. */
export function address(parts: {
	street: Text;
	apartment: Text;
	zip: Text;
	city: Text;
	country: Text;
}) {
	return joined(
		[
			joined([parts.street, parts.apartment], ' '),
			joined([parts.zip, parts.city], ' '),
			parts.country
		],
		', '
	);
}

function fee({ amount, currency }: { amount: number | null | undefined; currency: Text }) {
	if (amount === null || amount === undefined) return '';
	return formatMoney({ amount, currency: currency || 'EUR', locale: 'de-DE' });
}

/** An IBAN in groups of four, as it is printed and read aloud. */
export const groupedIban = (iban: string) =>
	iban
		.replace(/\s+/g, '')
		.toUpperCase()
		.replace(/(.{4})(?=.)/g, '$1 ');

export function placeholderValues({
	user,
	conference
}: PlaceholderSources): DocumentPlaceholderValues {
	const timeZone = conference.timezone;
	return {
		Name: joined([user.givenName, user.familyName], ' '),
		// a birthday is a calendar day, stored at UTC midnight
		Geburtsdatum: day({ date: user.birthday, timeZone: 'UTC' }),
		Adresse: address(user),
		Konferenz: conference.longTitle?.trim() || conference.title,
		Konferenzbeginn: day({ date: conference.startConference, timeZone }),
		Konferenzende: day({ date: conference.endConference, timeZone }),
		Gebühr: fee({ amount: conference.feeAmount, currency: conference.currency }),
		// one line each, as on a transfer form; the views print the line breaks
		Bankverbindung: joined(
			[
				conference.bankAccountHolder,
				conference.bankName,
				conference.iban?.trim() && `IBAN ${groupedIban(conference.iban)}`,
				conference.bic?.trim() && `BIC ${conference.bic.trim().toUpperCase()}`
			],
			'\n'
		),
		Postanschrift: joined(
			[
				conference.postalName,
				address({
					street: conference.postalStreet,
					apartment: conference.postalApartment,
					zip: conference.postalZip,
					city: conference.postalCity,
					country: conference.postalCountry
				})
			],
			', '
		)
	};
}

/** Placeholder values as they come over the API (JSON); anything missing prints empty. */
export function parsePlaceholderValues(raw: unknown): DocumentPlaceholderValues {
	const text = (name: keyof DocumentPlaceholderValues) => {
		const value: unknown =
			typeof raw === 'object' && raw !== null && name in raw
				? Object.entries(raw).find(([key]) => key === name)?.[1]
				: undefined;
		return typeof value === 'string' ? value : '';
	};
	return {
		Name: text('Name'),
		Geburtsdatum: text('Geburtsdatum'),
		Adresse: text('Adresse'),
		Konferenz: text('Konferenz'),
		Konferenzbeginn: text('Konferenzbeginn'),
		Konferenzende: text('Konferenzende'),
		Gebühr: text('Gebühr'),
		Bankverbindung: text('Bankverbindung'),
		Postanschrift: text('Postanschrift')
	};
}
