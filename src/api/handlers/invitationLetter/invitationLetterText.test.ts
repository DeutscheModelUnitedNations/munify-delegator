import { afterEach, describe, expect, test } from 'vitest';
import { overwriteGetLocale } from '#lib/paraglide/runtime';
import {
	fillLetterBody,
	letterBodySchema,
	generatedBody,
	letterText,
	placeholderValues,
	roughCount,
	salutationOf,
	type LetterFacts
} from './invitationLetterText';
import { letterFixture } from './letterFixture';

afterEach(() => overwriteGetLocale(() => 'de'));

describe('salutationOf', () => {
	const recipient = letterFixture().recipient;

	test('addresses by the stated gender, everybody else by full name', () => {
		overwriteGetLocale(() => 'de');
		expect(salutationOf({ kind: 'INVITATION', recipient })).toBe('Sehr geehrte Frau Kowalska,');
		expect(salutationOf({ kind: 'INVITATION', recipient: { ...recipient, gender: 'MALE' } })).toBe(
			'Sehr geehrter Herr Kowalska,'
		);
		for (const gender of ['DIVERSE', 'NO_STATEMENT', null] as const) {
			expect(salutationOf({ kind: 'INVITATION', recipient: { ...recipient, gender } })).toBe(
				'Guten Tag Maria Kowalska,'
			);
		}
		overwriteGetLocale(() => 'en');
		expect(salutationOf({ kind: 'INVITATION', recipient })).toBe('Dear Ms Kowalska,');
		expect(salutationOf({ kind: 'INVITATION', recipient: { ...recipient, gender: null } })).toBe(
			'Dear Maria Kowalska,'
		);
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

	test('leaves out the role column while nobody has a role', () => {
		overwriteGetLocale(() => 'de');
		const people = letterFixture().people.map((person) => ({ ...person, role: null }));
		const { table } = letterText(letterFixture({ people }));
		expect(table.headers).toEqual(['Name', 'Geburtsdatum']);
		expect(table.rows).toEqual([
			['Maria Kowalska', '02.02.1980'],
			['Aiko Tanaka', '14.03.2009'],
			['Zoë Yılmaz', '']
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

describe("the team's own text", () => {
	test('fills placeholders, keeps unknown ones and drops empty paragraphs', () => {
		overwriteGetLocale(() => 'de');
		const values = placeholderValues(letterFixture());
		expect(
			fillLetterBody({
				body: 'Vom {start} bis {end} in {place}.\nZeile zwei.\n\n{website}\n\n{typo}\n\n  \n',
				values: { ...values, website: '' }
			})
		).toEqual(['Vom 13. Mai 2027 bis 17. Mai 2027 in Stuttgart.\nZeile zwei.', '{typo}']);
	});

	test('names every committee and role, and the rough participant count', () => {
		overwriteGetLocale(() => 'en');
		const committees = ['A', 'B', 'C', 'D', 'E'];
		const values = placeholderValues(letterFixture({ committees }));
		expect(values.committees).toBe('A, B, C, D, and E');
		expect(values.participants).toBe('320');
		expect(values.longTitle).toBe('Model United Nations Baden-Württemberg 2027');
	});

	test('takes the place of the generated paragraphs, which the editor starts from', () => {
		overwriteGetLocale(() => 'de');
		const facts = letterFixture();
		expect(generatedBody(facts).split('\n\n')).toEqual(letterText(facts).paragraphs);
		const own = letterText({ ...facts, body: 'Für das Ministerium: {conference} in {place}.' });
		expect(own.paragraphs).toEqual(['Für das Ministerium: MUNBW 2027 in Stuttgart.']);
		expect(letterText({ ...facts, body: '   ' }).paragraphs).toEqual(letterText(facts).paragraphs);
	});
});

describe('the kinds of letters', () => {
	test('a registration confirmation confirms and says what it is for', () => {
		overwriteGetLocale(() => 'de');
		const text = letterText(letterFixture({ kind: 'REGISTRATION_CONFIRMATION' }));
		expect(text.subject).toBe('Bestätigung der Anmeldung zu MUNBW 2027');
		expect(text.salutation).toBe('Sehr geehrte Frau Kowalska,');
		expect(text.confirmation).toContain('angemeldet haben');
		expect(text.paragraphs[2]).toContain('Stipendiengebern');
	});

	test("an exemption request asks the school's head to excuse the people on the conference days", () => {
		overwriteGetLocale(() => 'de');
		const text = letterText(letterFixture({ kind: 'EXEMPTION_REQUEST' }));
		expect(text.subject).toBe('Bitte um Freistellung vom Unterricht für MUNBW 2027');
		expect(text.salutation).toBe('Sehr geehrte Damen und Herren,');
		expect(text.confirmation).toContain(
			'die hier genannten Personen für die Teilnahme an MUNBW 2027 vom 13. Mai 2027 bis zum 17. Mai 2027'
		);
		expect(text.paragraphs[2]).toContain('Freistellung vom Unterricht');
		const one = letterFixture({ kind: 'EXEMPTION_REQUEST' });
		expect(letterText({ ...one, people: one.people.slice(0, 1) }).confirmation).toContain(
			'die hier genannte Person'
		);
	});

	test('reads in English', () => {
		overwriteGetLocale(() => 'en');
		expect(letterText(letterFixture({ kind: 'EXEMPTION_REQUEST' })).salutation).toBe(
			'Dear Sir or Madam,'
		);
		expect(letterText(letterFixture({ kind: 'REGISTRATION_CONFIRMATION' })).subject).toBe(
			'Confirmation of registration for MUNBW 2027'
		);
	});
});

describe('letterBodySchema', () => {
	test('lets a letter without its own text through, and refuses a very long one', () => {
		expect(letterBodySchema.safeParse(undefined).success).toBe(true);
		expect(letterBodySchema.safeParse(null).success).toBe(true);
		expect(letterBodySchema.safeParse('Text').success).toBe(true);
		expect(letterBodySchema.safeParse('x'.repeat(8001)).success).toBe(false);
	});
});
