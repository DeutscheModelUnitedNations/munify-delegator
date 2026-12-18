import { afterEach, describe, expect, test } from 'vitest';
import { overwriteGetLocale } from '#lib/paraglide/runtime';
import { letterText, roughCount, salutationOf, type LetterFacts } from './invitationLetterText';
import { letterFixture } from './letterFixture';

afterEach(() => overwriteGetLocale(() => 'de'));

describe('salutationOf', () => {
	const recipient = letterFixture().recipient;

	test('addresses by the stated gender, everybody else by full name', () => {
		overwriteGetLocale(() => 'de');
		expect(salutationOf(recipient)).toBe('Sehr geehrte Frau Kowalska,');
		expect(salutationOf({ ...recipient, gender: 'MALE' })).toBe('Sehr geehrter Herr Kowalska,');
		for (const gender of ['DIVERSE', 'NO_STATEMENT', null] as const) {
			expect(salutationOf({ ...recipient, gender })).toBe('Guten Tag Maria Kowalska,');
		}
		overwriteGetLocale(() => 'en');
		expect(salutationOf(recipient)).toBe('Dear Ms Kowalska,');
		expect(salutationOf({ ...recipient, gender: null })).toBe('Dear Maria Kowalska,');
	});
});

describe('roughCount', () => {
	test('rounds down to tens, keeps small groups exact and leaves out tiny ones', () => {
		expect(roughCount(327)).toBe(320);
		expect(roughCount(30)).toBe(30);
		expect(roughCount(24)).toBe(24);
		expect(roughCount(9)).toBeUndefined();
	});
});

describe('letterText', () => {
	test('lists the recipient first, then everybody by family name', () => {
		overwriteGetLocale(() => 'de');
		const { table } = letterText(letterFixture());
		expect(table.rows).toEqual([
			['Maria Kowalska', '02.02.1980', 'Supervisor'],
			['Aiko Tanaka', '14.03.2009', 'France, General Assembly'],
			['Zoë Yılmaz', '', '']
		]);
	});

	test('states the conference from its data, in German', () => {
		overwriteGetLocale(() => 'de');
		const text = letterText(letterFixture());
		expect(text.subject).toBe('Einladung zu MUNBW 2027');
		expect(text.placeDate).toBe('Stuttgart, den 17. Dezember 2026');
		expect(text.confirmation).toContain('dass Sie sowie die weiteren hier genannten Personen');
		const [about, organiser, invitation, moreInfo] = text.paragraphs;
		expect(about).toContain('vom 13. Mai 2027 bis zum 17. Mai 2027 in Stuttgart');
		expect(about).toContain('Etwa 320 Schüler*innen zwischen 15 und 21 Jahren');
		expect(about).toContain('Simuliert werden General Assembly und Security Council.');
		expect(about).toContain('Rollen wie Press');
		expect(organiser).toContain('Deutsche Model United Nations (DMUN) e.V.');
		expect(invitation).toContain('nach Stuttgart einladen');
		expect(moreInfo).toContain('https://munbw.de');
		expect(text.senderLines).toEqual([
			'MUNBW 2027',
			'Felix Beispiel',
			'Participant Care',
			'',
			'Deutsche Model United Nations (DMUN) e.V.',
			'Birkenweg 1',
			'24235 Laboe',
			'',
			'care@munbw.de',
			'https://munbw.de'
		]);
		expect(text.footer).toContain('Model United Nations Baden-Württemberg 2027 ist ein Projekt');
	});

	test('reads in English', () => {
		overwriteGetLocale(() => 'en');
		const text = letterText(letterFixture());
		expect(text.subject).toBe('Invitation to MUNBW 2027');
		expect(text.table.headers).toEqual(['Name', 'Date of birth', 'Role']);
		expect(text.paragraphs[0]).toContain('About 320 students aged 15 to 21');
		expect(text.closing).toBe('Yours sincerely');
	});

	test('leaves out what the conference does not have', () => {
		overwriteGetLocale(() => 'de');
		const facts = letterFixture();
		const bare: LetterFacts = {
			...facts,
			conference: {
				...facts.conference,
				location: null,
				website: null,
				participantMinAge: null,
				participantMaxAge: null
			},
			offeredSeats: 0,
			committees: [],
			customRoles: []
		};
		const text = letterText(bare);
		expect(text.placeDate).toBe('17. Dezember 2026');
		expect(text.paragraphs[0]).toContain('bis zum 17. Mai 2027 stattfindet.');
		expect(text.paragraphs[0]).not.toContain('Etwa');
		expect(text.paragraphs[0]).not.toContain('Simuliert');
		expect(text.paragraphs[2]).toContain('zur Konferenz einladen');
		expect(text.paragraphs[3]).toBe('Für Ihre Fragen stehe ich Ihnen gern zur Verfügung.');
		expect(text.senderLines.at(-1)).toBe('care@munbw.de');
	});

	test('names only some committees of many', () => {
		overwriteGetLocale(() => 'de');
		const committees = ['A', 'B', 'C', 'D', 'E'];
		expect(letterText(letterFixture({ committees })).paragraphs[0]).toContain(
			'Simuliert werden unter anderem A, B, C und D.'
		);
	});

	test('words the confirmation by whether the recipient takes part', () => {
		overwriteGetLocale(() => 'de');
		const facts = letterFixture();
		const self = facts.people.filter((person) => person.userId === 'teacher');
		const others = facts.people.filter((person) => person.userId !== 'teacher');
		expect(letterText({ ...facts, people: self }).confirmation).toContain(
			'dass Sie sich zu MUNBW 2027 angemeldet haben'
		);
		const forOthers = letterText({ ...facts, people: others });
		expect(forOthers.confirmation).toContain('dass die hier genannten Personen');
		expect(forOthers.paragraphs[2]).toContain('die genannten Personen');
	});
});
