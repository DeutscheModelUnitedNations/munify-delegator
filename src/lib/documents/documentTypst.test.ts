import { describe, expect, it } from 'vitest';
import { signedDocumentToTypst, type SignedDocumentInput } from './documentTypst';
import { ID, INFO_ID, infoDocument, mediaDocument } from './testContent';

const input = (overrides: Partial<SignedDocumentInput> = {}): SignedDocumentInput => ({
	title: 'Einwilligung Bildnutzung',
	conference: 'MUN-SH 2027',
	content: mediaDocument(),
	version: { number: 3, hash: 'abcdef0123456789' },
	facts: { minor: false, participation: 'DELEGATE' },
	answers: { [ID.photo]: true, [ID.press]: true, [ID.channel]: [ID.optWeb] },
	placeholders: {
		Name: 'Ada #Lovelace',
		Geburtsdatum: '',
		Adresse: '',
		Konferenz: '',
		Konferenzbeginn: '',
		Konferenzende: '',
		Gebühr: '',
		Bankverbindung: '',
		Postanschrift: ''
	},
	signer: {
		name: 'Ada Lovelace',
		signedAt: '04.12.2026, 14:00',
		via: 'digital',
		ip: '203.0.113.7',
		userAgent: 'Firefox'
	},
	references: [{ title: 'Bedingungen', number: 2, hash: '99887766554433' }],
	labels: {
		auditTitle: 'Nachweis der Unterschrift',
		signedBy: 'Unterschrieben von',
		signedAt: 'Am',
		via: 'Wie',
		ip: 'IP-Adresse',
		userAgent: 'Browser',
		document: 'Dokument',
		version: 'Fassung',
		hash: 'Prüfsumme',
		references: 'Verweise',
		minor: 'Minderjährig',
		yes: 'ja',
		no: 'nein',
		signature: 'Unterschrift',
		notAnswered: 'keine Angabe'
	},
	brand: 'dmun',
	lang: 'de',
	...overrides
});

describe('signedDocumentToTypst', () => {
	it('prints what showed with the answers, and the proof', () => {
		const source = signedDocumentToTypst(input());
		expect(source).toContain('Hiermit willige ich ein.');
		expect(source).toContain('Fotos');
		expect(source).toContain('Website');
		// the text field shows only for minors
		expect(source).not.toContain('Einschränkungen');
		expect(source).toContain('Nachweis der Unterschrift');
		expect(source).toContain('203\\.0\\.113\\.7');
		expect(source).toContain('abcdef0123456789');
		expect(source).toContain('#raw("99887766")');
		expect(source).toContain('Fassung 3 · abcdef01');
	});

	it('hides fields whose condition does not hold and shows minors their questions', () => {
		const adult = signedDocumentToTypst(input({ answers: {} }));
		expect(adult).not.toContain('Presse');
		const minor = signedDocumentToTypst(
			input({ facts: { minor: true, participation: 'DELEGATE' } })
		);
		expect(minor).toContain('Einschränkungen');
		expect(minor).toContain('keine Angabe');
	});

	it('escapes what people typed', () => {
		const source = signedDocumentToTypst(
			input({ signer: { ...input().signer, name: 'A #strong[x] $y$' } })
		);
		expect(source).not.toContain('A #strong[x]');
	});

	it('prints every kind of text the editor makes', () => {
		const text = (
			value: string,
			marks?: { type: 'bold' | 'italic' | 'link'; attrs?: Record<string, unknown> }[]
		) => ({
			type: 'text',
			text: value,
			...(marks ? { marks } : {})
		});
		const item = (value: string) => ({
			type: 'listItem',
			content: [{ type: 'paragraph', content: [text(value)] }]
		});
		const source = signedDocumentToTypst(
			input({
				content: {
					type: 'doc',
					content: [
						{ type: 'heading', attrs: { level: 3 }, content: [text('Abschnitt')] },
						{
							type: 'paragraph',
							content: [
								text('fett', [{ type: 'bold' }]),
								{ type: 'hardBreak' },
								text('Seite', [{ type: 'link', attrs: { href: 'https://dmun.de' } }]),
								{ type: 'placeholder', attrs: { name: 'Name' } },
								{ type: 'documentLink', attrs: { documentId: 'x', label: 'Bedingungen' } }
							]
						},
						{ type: 'bulletList', content: [item('eins')] },
						{ type: 'orderedList', content: [item('zwei')] },
						{ type: 'blockquote', content: [{ type: 'paragraph', content: [text('Zitat')] }] },
						{ type: 'horizontalRule' },
						{
							type: 'documentField',
							attrs: {
								fieldId: ID.reason,
								fieldType: 'date',
								label: 'Tag',
								required: false
							}
						},
						{
							type: 'documentField',
							attrs: {
								fieldId: ID.optSocial,
								fieldType: 'number',
								label: 'Zahl',
								required: false,
								integer: true
							}
						},
						{ type: 'documentField', attrs: { fieldId: 'broken' } }
					]
				},
				answers: { [ID.reason]: '2027-03-01', [ID.optSocial]: 4 }
			})
		);
		expect(source).toContain('#heading(level: 2)[Abschnitt]');
		expect(source).toContain('#strong[fett];');
		expect(source).toContain('#linebreak();');
		expect(source).toContain('#link("https://dmun.de")[Seite]');
		expect(source).toContain('#emph[Bedingungen];');
		expect(source).toContain('#list([eins])');
		expect(source).toContain('#enum([zwei])');
		expect(source).toContain('#quote(block: true)[Zitat]');
		expect(source).toContain('#line(length: 100%');
		expect(source).toContain('01\\.03\\.2027');
		expect(source).toContain('#linebreak() 4]');
	});

	it('marks a question left open', () => {
		const source = signedDocumentToTypst(
			input({ facts: { minor: true, participation: 'DELEGATE' }, answers: { [ID.photo]: true } })
		);
		expect(source).toContain('keine Angabe');
	});
});

describe('signedDocumentToTypst with sentences and info blocks', () => {
	it('prints an answer inside its sentence and info text only for whom it showed', () => {
		const typst = (facts: SignedDocumentInput['facts'], answers: SignedDocumentInput['answers']) =>
			signedDocumentToTypst(input({ content: infoDocument(), facts, answers }));
		const adult = typst({ minor: false, participation: 'SINGLE' }, { [INFO_ID.city]: 'Kiel' });
		expect(adult).toContain('Ich wohne in #underline[Kiel] und komme gern.');
		expect(adult).not.toContain('Nur für Minderjährige');
		const minor = typst({ minor: true, participation: 'SINGLE' }, {});
		expect(minor).toContain('Nur für Minderjährige');
		// nothing answered: a line to write on
		expect(minor).toContain('#box(width: 3cm, stroke: (bottom: 0.6pt))[]');
	});
});
