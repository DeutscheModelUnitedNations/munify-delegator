import { describe, expect, it } from 'vitest';
import {
	createNameMatcher,
	MASK,
	maskNames,
	maskReviewDocument,
	type MaskedPerson
} from './reviewNameMask';

function masked({
	text,
	person = { givenName: 'Anna', familyName: 'Müller' },
	pseudonyms = []
}: {
	text: string;
	person?: MaskedPerson;
	pseudonyms?: string[];
}) {
	const matcher = createNameMatcher({ people: [person], pseudonyms });
	if (!matcher) throw new Error('no matcher');
	return maskNames({ matcher, text });
}

describe('maskNames', () => {
	it('masks the full name as one', () => {
		expect(masked({ text: 'Viele Grüße\nAnna Müller' })).toBe(`Viele Grüße\n${MASK}`);
	});

	it('masks name parts on their own, in any case', () => {
		expect(masked({ text: 'Liebe Grüße, anna' })).toBe(`Liebe Grüße, ${MASK}`);
		expect(masked({ text: 'Frag gern Frau Müller.' })).toBe(`Frag gern Frau ${MASK}.`);
	});

	it('ignores umlaut spellings and accents', () => {
		expect(masked({ text: 'Anna Mueller' })).toBe(MASK);
		expect(masked({ text: 'Anna Muller' })).toBe(MASK);
		expect(
			masked({ text: 'Grüße, Rene Muller', person: { givenName: 'René', familyName: 'Mueller' } })
		).toBe(`Grüße, ${MASK}`);
	});

	it('masks possessives', () => {
		expect(masked({ text: "Annas Anmerkungen und Anna's Liste sind gut." })).toBe(
			`${MASK} Anmerkungen und ${MASK} Liste sind gut.`
		);
	});

	it('masks typos of longer capitalised names', () => {
		const person = { givenName: 'Johanna', familyName: 'Schneidermann' };
		expect(masked({ text: 'Gruß, Johana', person })).toBe(`Gruß, ${MASK}`);
		expect(masked({ text: 'Gruß, Schneidermam', person })).toBe(`Gruß, ${MASK}`);
	});

	it('takes short names literally', () => {
		const person = { givenName: 'Max', familyName: 'Ott' };
		expect(masked({ text: 'Ein maximal guter Text. Max', person })).toBe(
			`Ein maximal guter Text. ${MASK}`
		);
		expect(masked({ text: 'Mix', person })).toBe('Mix');
	});

	it('masks a middle name the profile does not know', () => {
		expect(masked({ text: 'Viele Grüße, Anna Lena Müller' })).toBe(`Viele Grüße, ${MASK}`);
		expect(masked({ text: 'Viele Grüße\nAnna Lena' })).toBe(`Viele Grüße\n${MASK}`);
		expect(masked({ text: 'Lena Müller' })).toBe(MASK);
	});

	it('masks a profile middle name used or left out', () => {
		const person = { givenName: 'Anna Maria', familyName: 'Müller' };
		expect(masked({ text: 'Anna Müller', person })).toBe(MASK);
		expect(masked({ text: 'Maria', person })).toBe(MASK);
		expect(masked({ text: 'Anna Maria Müller', person })).toBe(MASK);
	});

	it('masks hyphenated names and their parts', () => {
		const person = { givenName: 'Hans-Peter', familyName: 'Schmidt-Lüdenscheidt' };
		expect(masked({ text: 'Peter Lüdenscheidt', person })).toBe(MASK);
		expect(masked({ text: 'Hans-Peter Schmidt-Lüdenscheidt', person })).toBe(MASK);
	});

	it('masks several unknown middle names closing a signature', () => {
		expect(masked({ text: 'Viele Grüße\nAnna Lena Maria' })).toBe(`Viele Grüße\n${MASK}`);
		expect(masked({ text: 'Danke, Anna Lena Maria!' })).toBe(`Danke, ${MASK}!`);
		expect(masked({ text: 'Anna Lena hat Recht.' })).toBe(`${MASK} Lena hat Recht.`);
	});

	it('reads initials beyond the Basic Multilingual Plane', () => {
		const person = { givenName: '\u{10400}na', familyName: 'Müller' };
		expect(masked({ text: 'Grüße, \u{10400}M', person })).toBe(`Grüße, ${MASK}`);
	});

	it('masks initials', () => {
		expect(masked({ text: 'Grüße, A. Müller' })).toBe(`Grüße, ${MASK}`);
		expect(masked({ text: 'Grüße, Anna M.' })).toBe(`Grüße, ${MASK}`);
		expect(masked({ text: 'Grüße, AM' })).toBe(`Grüße, ${MASK}`);
		expect(masked({ text: 'Grüße, A.M.' })).toBe(`Grüße, ${MASK}`);
	});

	it('leaves greetings and the text around names alone', () => {
		expect(masked({ text: 'Hallo liebe Delegation, Herr Müller hilft gern.' })).toBe(
			`Hallo liebe Delegation, Herr ${MASK} hilft gern.`
		);
		expect(masked({ text: 'Die Resolution ist gut.' })).toBe('Die Resolution ist gut.');
	});

	it('masks a pseudonym as a whole and by its distinctive words', () => {
		expect(masked({ text: 'Dein Team Bärenstark', pseudonyms: ['Dein Team Bärenstark'] })).toBe(
			MASK
		);
		expect(masked({ text: 'Gruß vom Bärenstark', pseudonyms: ['Team Bärenstark'] })).toBe(
			`Gruß vom ${MASK}`
		);
		expect(masked({ text: 'Euer Dein Team', pseudonyms: ['Dein Team'] })).toBe(`Euer ${MASK}`);
	});

	it('masks the preferred username', () => {
		expect(
			masked({
				text: 'Gruß, Nanni',
				person: { givenName: 'Anna', familyName: 'Müller', preferredUsername: 'nanni' }
			})
		).toBe(`Gruß, ${MASK}`);
	});
});

describe('createNameMatcher', () => {
	it('has nothing to look for without names', () => {
		expect(
			createNameMatcher({ people: [{ givenName: null, familyName: ' ' }], pseudonyms: [null] })
		).toBeUndefined();
	});
});

describe('maskReviewDocument', () => {
	const matcher = createNameMatcher({
		people: [{ givenName: 'Anna', familyName: 'Müller' }],
		pseudonyms: []
	});

	it('masks text nodes, keeps structure and marks', () => {
		const value = {
			type: 'doc',
			content: [
				{ type: 'paragraph', content: [{ type: 'text', text: 'Gutes Papier!' }] },
				{
					type: 'paragraph',
					content: [
						{ type: 'text', text: 'Viele Grüße' },
						{ type: 'hardBreak' },
						{ type: 'text', text: 'Anna', marks: [{ type: 'bold' }] },
						{ type: 'text', text: ' Müller' }
					]
				}
			]
		};
		expect(maskReviewDocument({ value, matcher })).toEqual({
			type: 'doc',
			content: [
				{ type: 'paragraph', content: [{ type: 'text', text: 'Gutes Papier!' }] },
				{
					type: 'paragraph',
					content: [
						{ type: 'text', text: 'Viele Grüße' },
						{ type: 'hardBreak' },
						{ type: 'text', text: MASK, marks: [{ type: 'bold' }] }
					]
				}
			]
		});
	});

	it('masks names in link targets and other attributes', () => {
		const value = {
			type: 'doc',
			content: [
				{
					type: 'paragraph',
					content: [
						{
							type: 'text',
							text: 'Anna Müller',
							marks: [{ type: 'link', attrs: { href: 'mailto:anna.mueller@example.org' } }]
						}
					]
				},
				{ type: 'image', attrs: { alt: 'Foto von Anna', src: 'https://example.org/a.png' } }
			]
		};
		const text = JSON.stringify(maskReviewDocument({ value, matcher }));
		expect(text).not.toMatch(/anna|m(ü|ue)ller/i);
		expect(text).toContain('https://example.org/a.png');
	});

	it('masks blocks standing beside text', () => {
		const value = {
			type: 'doc',
			content: [
				{
					type: 'paragraph',
					content: [
						{ type: 'text', text: 'Gut.' },
						{ type: 'paragraph', content: [{ type: 'text', text: 'Anna Müller' }] }
					]
				}
			]
		};
		expect(JSON.stringify(maskReviewDocument({ value, matcher }))).not.toMatch(/Anna|Müller/);
	});

	it('masks names in lists and quotes', () => {
		const value = {
			type: 'doc',
			content: [
				{
					type: 'bulletList',
					content: [
						{
							type: 'listItem',
							content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Frag Anna' }] }]
						}
					]
				}
			]
		};
		expect(JSON.stringify(maskReviewDocument({ value, matcher }))).toContain(`Frag ${MASK}`);
	});

	it('fails closed for anything but a document, and without names', () => {
		expect(maskReviewDocument({ value: 'Anna', matcher })).toBeUndefined();
		expect(maskReviewDocument({ value: { type: 'paragraph' }, matcher })).toBeUndefined();
		expect(
			maskReviewDocument({ value: { type: 'doc', content: [{ type: 3 }] }, matcher })
		).toBeUndefined();
		expect(maskReviewDocument({ value: { type: 'doc', content: [] }, matcher: undefined })).toBe(
			undefined
		);
	});
});
