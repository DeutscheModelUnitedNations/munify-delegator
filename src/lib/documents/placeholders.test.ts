import { describe, expect, it } from 'vitest';
import {
	groupedIban,
	parsePlaceholderValues,
	placeholderValues,
	type PlaceholderSources
} from './placeholders';

const sources: PlaceholderSources = {
	user: {
		givenName: 'Ada',
		familyName: 'Lovelace',
		birthday: new Date('2009-03-07T00:00:00Z'),
		street: 'Hauptstraße 1',
		apartment: null,
		zip: '24103',
		city: 'Kiel',
		country: 'DEU'
	},
	conference: {
		title: 'MUN-SH 2027',
		longTitle: 'Model United Nations Schleswig-Holstein 2027',
		// 23:30 UTC is already the next day in Berlin
		startConference: new Date('2027-03-01T23:30:00Z'),
		endConference: new Date('2027-03-05T12:00:00Z'),
		timezone: 'Europe/Berlin',
		feeAmount: 85,
		currency: 'EUR',
		bankAccountHolder: 'DMUN e.V.',
		bankName: 'GLS Bank',
		iban: 'DE00 0000',
		bic: 'GENODEM1GLS',
		postalName: 'DMUN e.V.',
		postalStreet: 'Postfach 1',
		postalApartment: '',
		postalZip: '10001',
		postalCity: 'Berlin',
		postalCountry: null
	}
};

describe('placeholderValues', () => {
	it('prints the details the German way', () => {
		expect(placeholderValues(sources)).toEqual({
			Name: 'Ada Lovelace',
			Geburtsdatum: '07.03.2009',
			Adresse: 'Hauptstraße 1, 24103 Kiel, DEU',
			Konferenz: 'Model United Nations Schleswig-Holstein 2027',
			Konferenzbeginn: '02.03.2027',
			Konferenzende: '05.03.2027',
			Gebühr: '85,00 €',
			Bankverbindung: 'DMUN e.V.\nGLS Bank\nIBAN DE00 0000\nBIC GENODEM1GLS',
			Postanschrift: 'DMUN e.V., Postfach 1, 10001 Berlin'
		});
	});

	it('leaves unknown values empty', () => {
		const values = placeholderValues({
			user: { ...sources.user, birthday: null, street: null, zip: null, city: null, country: null },
			conference: { ...sources.conference, longTitle: null, feeAmount: null, iban: null, bic: null }
		});
		expect(values.Geburtsdatum).toBe('');
		expect(values.Adresse).toBe('');
		expect(values.Gebühr).toBe('');
		expect(values.Konferenz).toBe('MUN-SH 2027');
		expect(values.Bankverbindung).toBe('DMUN e.V.\nGLS Bank');
	});
});

describe('groupedIban', () => {
	it('groups an IBAN in fours, however it was typed', () => {
		expect(groupedIban('de89370400440532013000')).toBe('DE89 3704 0044 0532 0130 00');
		expect(groupedIban(' DE89 3704 0044 0532 0130 00 ')).toBe('DE89 3704 0044 0532 0130 00');
	});
});

describe('parsePlaceholderValues', () => {
	it('keeps strings and empties the rest', () => {
		const values = parsePlaceholderValues({ Name: 'Ada', Adresse: 3 });
		expect(values.Name).toBe('Ada');
		expect(values.Adresse).toBe('');
		expect(parsePlaceholderValues(null).Name).toBe('');
	});
});
