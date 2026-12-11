import { describe, expect, test } from 'vitest';
import {
	conferenceEventJsonLd,
	jsonLdScript,
	localeLinks,
	pageTitle,
	type PublicConference
} from './seo';

describe('pageTitle', () => {
	test('puts the page first and the product last', () => {
		expect(pageTitle({ title: 'Konferenzen' })).toBe('Konferenzen – MUNify DELEGATOR');
		expect(pageTitle({})).toBe('MUNify DELEGATOR');
		expect(pageTitle({ title: 'X', dev: true })).toBe('[dev] X – MUNify DELEGATOR');
	});
});

describe('localeLinks', () => {
	test('names both locales and German as x-default, without query and fragment', () => {
		const links = localeLinks({
			url: new URL('https://d.example/en/docs/a?tab=1#part'),
			locale: 'en'
		});
		expect(links.canonical).toBe('https://d.example/en/docs/a');
		expect(links.alternates).toEqual([
			{ hreflang: 'en', href: 'https://d.example/en/docs/a' },
			{ hreflang: 'de', href: 'https://d.example/docs/a' }
		]);
		expect(links.xDefault).toBe('https://d.example/docs/a');
		expect(links.ogLocale).toBe('en_GB');
		expect(links.ogLocaleAlternates).toEqual(['de_DE']);
	});

	test('a page shown in a fallback locale is a copy: canonical to the original, no alternates', () => {
		const links = localeLinks({
			url: new URL('https://d.example/en/docs/a'),
			locale: 'en',
			contentLocale: 'de'
		});
		expect(links.canonical).toBe('https://d.example/docs/a');
		expect(links.alternates).toEqual([]);
		expect(links.ogLocale).toBe('de_DE');
	});
});

describe('jsonLdScript', () => {
	test('cannot be closed by text inside it', () => {
		const script = jsonLdScript({ name: '</script><script>alert(1)</script>' });
		expect(script.match(/<\/script>/g)).toHaveLength(1);
		expect(script).toContain('\\u003c/script>');
	});
});

describe('conferenceEventJsonLd', () => {
	const conference: PublicConference = {
		title: 'MUNBW 2027',
		longTitle: 'Model United Nations Baden-Württemberg 2027',
		location: 'Stuttgart',
		website: 'https://munbw.de',
		startConference: new Date('2027-05-20T08:00:00Z'),
		endConference: new Date('2027-05-23T16:00:00Z'),
		applicationDeadline: new Date('2027-02-01T23:00:00Z'),
		state: 'PARTICIPANT_REGISTRATION',
		feeAmount: 85,
		currency: 'EUR'
	};
	const url = 'https://d.example/dashboard/c1';

	test('describes the conference as an offline event by DMUN', () => {
		const event = conferenceEventJsonLd({ conference, url, description: 'd' });
		expect(event).toMatchObject({
			'@type': 'Event',
			name: 'Model United Nations Baden-Württemberg 2027',
			alternateName: 'MUNBW 2027',
			startDate: '2027-05-20T08:00:00.000Z',
			endDate: '2027-05-23T16:00:00.000Z',
			location: { '@type': 'Place', name: 'Stuttgart' },
			organizer: { name: 'Deutsche Model United Nations e.V.' },
			sameAs: 'https://munbw.de'
		});
	});

	test('offers the application until the deadline while registration is open', () => {
		const event = conferenceEventJsonLd({ conference, url, description: 'd' });
		expect(event.offers).toEqual({
			'@type': 'Offer',
			url,
			availability: 'https://schema.org/InStock',
			validThrough: '2027-02-01T23:00:00.000Z',
			price: 85,
			priceCurrency: 'EUR'
		});
	});

	test('has no offer once registration closed, and leaves out what is unknown', () => {
		const event = conferenceEventJsonLd({
			conference: {
				...conference,
				state: 'PREPARATION',
				longTitle: null,
				location: null,
				website: null
			},
			url,
			description: 'd'
		});
		expect(event).not.toHaveProperty('offers');
		expect(event).not.toHaveProperty('location');
		expect(event).not.toHaveProperty('sameAs');
		expect(event).not.toHaveProperty('alternateName');
		expect(event.name).toBe('MUNBW 2027');
	});
});
