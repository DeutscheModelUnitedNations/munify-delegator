import type { GuardianSheetInput } from './guardianSheetTypst';
import { guardianDocumentBlocks, type SignedDocumentInput } from './documentTypst';
import type { DocumentContent } from './schema';

/** Ids and a small media consent document the tests share. */
export const ID = {
	photo: '20000000-0000-4000-8000-000000000001',
	press: '20000000-0000-4000-8000-000000000002',
	reason: '20000000-0000-4000-8000-000000000003',
	channel: '20000000-0000-4000-8000-000000000004',
	optWeb: '30000000-0000-4000-8000-000000000001',
	optSocial: '30000000-0000-4000-8000-000000000002',
	terms: '40000000-0000-4000-8000-000000000001'
} as const;

const paragraph = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] });

export function mediaDocument(): DocumentContent {
	return {
		type: 'doc',
		content: [
			paragraph('Hiermit willige ich ein.'),
			{ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Formen' }] },
			paragraph('Ich, '),
			{
				type: 'documentField',
				attrs: {
					fieldId: ID.photo,
					fieldType: 'checkbox',
					label: 'Fotos',
					required: false
				}
			},
			{ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Zwecke' }] },
			{
				type: 'documentField',
				attrs: {
					fieldId: ID.press,
					fieldType: 'checkbox',
					label: 'Presse',
					required: true,
					condition: { field: ID.photo, equals: true }
				}
			},
			{
				type: 'documentField',
				attrs: {
					fieldId: ID.channel,
					fieldType: 'choice',
					label: 'Kanäle',
					required: false,
					multiple: true,
					options: [
						{ optionId: ID.optWeb, label: 'Website' },
						{ optionId: ID.optSocial, label: 'Social Media' }
					],
					condition: { field: ID.photo, equals: true }
				}
			},
			{
				type: 'documentField',
				attrs: {
					fieldId: ID.reason,
					fieldType: 'text',
					label: 'Einschränkungen',
					required: true,
					multiline: true,
					maxLength: 20,
					condition: { all: [{ field: ID.photo, equals: true }, { minor: true }] }
				}
			}
		]
	};
}

/** `mediaDocument` as an older text had it: photos and channels marked for the guardians (`guardianConsent`). */
export function guardianMediaDocument(): DocumentContent {
	const content = mediaDocument();
	return {
		...content,
		content: content.content?.map((node) =>
			node.type === 'documentField' &&
			(node.attrs?.fieldId === ID.photo || node.attrs?.fieldId === ID.channel)
				? { ...node, attrs: { ...node.attrs, guardianConsent: true } }
				: node
		)
	};
}

/** Ids of `infoDocument`. */
export const INFO_ID = {
	city: '50000000-0000-4000-8000-000000000001',
	minors: '60000000-0000-4000-8000-000000000001',
	school: '50000000-0000-4000-8000-000000000002'
} as const;

/**
 * A sentence with a field inside it, then text only minors read, holding a required field of its
 * own.
 */
export function infoDocument(): DocumentContent {
	return {
		type: 'doc',
		content: [
			{
				type: 'paragraph',
				content: [
					{ type: 'text', text: 'Ich wohne in ' },
					{
						type: 'documentInlineField',
						attrs: {
							fieldId: INFO_ID.city,
							fieldType: 'text',
							label: 'Wohnort',
							required: true,
							multiline: false,
							maxLength: 100
						}
					},
					{ type: 'text', text: ' und komme gern.' }
				]
			},
			{
				type: 'documentInfo',
				attrs: { infoId: INFO_ID.minors, condition: { minor: true } },
				content: [
					paragraph('Nur für Minderjährige.'),
					{
						type: 'documentField',
						attrs: {
							fieldId: INFO_ID.school,
							fieldType: 'text',
							label: 'Schule',
							required: true,
							multiline: false,
							maxLength: 100
						}
					}
				]
			}
		]
	};
}

/** A signed media consent as the PDF prints it, for the template's tests. */
export const signedDocumentInput = (
	overrides: Partial<SignedDocumentInput> = {}
): SignedDocumentInput => ({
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

/** A guardian sheet for two guardians, for the template's tests. */
export const guardianSheetInput: GuardianSheetInput = {
	brand: 'dmun',
	lang: 'de',
	conference: 'MUN-SH 2027',
	labels: {
		title: 'Einverständnis der Erziehungsberechtigten',
		intro: 'Bitte unterschreibt.',
		child: 'Kind',
		birthday: 'Geburtsdatum',
		address: 'Adresse',
		version: 'Fassung',
		signedAt: 'unterschrieben am',
		placeDate: 'Ort, Datum',
		signature: 'Unterschrift',
		signatureFor: 'Unterschrift der Erziehungsberechtigten zu',
		childSigned: ({ name, date }) => `Von ${name} unterschrieben am ${date}`,
		guardian: (number) => `Erziehungsberechtigte*r ${number}`,
		readOnly: 'Nur zum Lesen: nicht ausdrucken, nicht mitschicken.',
		signPage: 'Unterschreiben und zurückschicken',
		references: 'Verwiesene Dokumente'
	},
	child: { name: 'Kim Kind', birthday: '01.02.2011', address: 'Teststraße 1, 24103 Kiel' },
	documents: [
		{
			documentId: 'document-media',
			title: 'Einwilligung Bildnutzung',
			number: 2,
			hash: 'abcdef0123456789',
			signedAt: '03.12.2026',
			blocks: guardianDocumentBlocks({
				content: guardianMediaDocument(),
				facts: { minor: true, participation: 'DELEGATE' },
				answers: { [ID.photo]: true, [ID.press]: true, [ID.channel]: [ID.optWeb] },
				placeholders: signedDocumentInput().placeholders,
				labels: { notAnswered: 'nicht beantwortet' },
				headingShift: 2
			}),
			guardianText: 'Wir willigen ein #ernsthaft.'
		}
	],
	references: [
		{
			title: 'Vertragsbedingungen',
			number: 3,
			hash: '0123456789abcdef',
			body: '§ 1 – Vertragsparteien'
		}
	],
	guardians: ['Gabi Kind', 'Gerd Kind']
};
