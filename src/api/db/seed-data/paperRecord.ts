import type { GuideNode } from '#lib/guide/document';
import { parseDocumentContent, type DocumentContent } from '#lib/documents/schema';

/**
 * The record of the paper registration (migration `digital_documents`): every conference with
 * recorded paper values got this paper-only document, asking every part. Whoever's paper
 * registration was complete (as main's statistics counted it) holds a PAPER signature answering it
 * with their values; everyone else with values has them as saved answers (and the team's problem
 * mark where a status was a problem) until participant care records their signature. The migration
 * holds its JSON and hash as text; `paperRecord.test.ts` keeps both equal to what is built here.
 * Field and option ids are fixed.
 */

export const PAPER_RECORD_TITLE = 'Papieranmeldung (bisher)';

const uuid = (prefix: string, n: number) =>
	`${prefix}${n.toString(16).padStart(4, '0')}-0000-4000-8000-000000000000`;
export const paperRecordFieldId = (n: number) => uuid('d0c2', n);
export const paperRecordOptionId = ({ field, option }: { field: number; option: number }) =>
	uuid('d0c3', field * 16 + option);

/** Values as the old columns held them, with their labels; an answer is the value's option. */
type Values = readonly (readonly [value: string, label: string])[];

const STATUS: Values = [
	['DONE', 'Erledigt'],
	['PROBLEM', 'Problem'],
	['PENDING', 'Ausstehend'],
	['NEEDS_HUMAN_REVIEW', 'Zu prüfen']
];
const PHOTO: Values = [
	['NOT_SET', 'Noch nicht festgelegt'],
	['NOT_ALLOWED', 'Keine Fotos erlaubt'],
	['PARTIALLY_ALLOWED', 'Teilweise erlaubt'],
	['ALLOWED_ALL', 'Fotos uneingeschränkt erlaubt']
];
const READING: Values = [
	['yes', 'Angekreuzt oder ausgefüllt'],
	['no', 'Leer'],
	['unclear', 'Nicht sicher lesbar']
];

/** The paper registration's three statuses, by their `conference_participant` column. */
export const PAPER_RECORD_STATUSES = [
	{ n: 1, column: 'terms_and_conditions', label: 'Vertrag', values: STATUS },
	{
		n: 2,
		column: 'guardian_consent',
		label: 'Einwilligung der Erziehungsberechtigten',
		values: STATUS
	},
	{ n: 3, column: 'media_consent', label: 'Einwilligung zur Bildnutzung', values: STATUS }
] as const;

/** `conference_participant.media_consent_status`. */
export const PAPER_RECORD_PHOTO = { n: 4, label: 'Fotostatus', values: PHOTO } as const;

/** What was read off the scans (`agreement_detail`), by `agreement_field`. */
export const PAPER_RECORD_READINGS = (
	[
		['termsAccepted', 'Vertrag: Bedingungen akzeptiert'],
		['termsPlaceDate', 'Vertrag: Ort und Datum'],
		['termsSignature', 'Vertrag: Unterschrift'],
		['guardianPlaceDate', 'Vertrag, Erziehungsberechtigte: Ort und Datum'],
		['guardian1Name', 'Vertrag, erste*r Erziehungsberechtigte*r: Name'],
		['guardian2Name', 'Vertrag, zweite*r Erziehungsberechtigte*r: Name'],
		['guardian1Signature', 'Vertrag, erste*r Erziehungsberechtigte*r: Unterschrift'],
		['guardian2Signature', 'Vertrag, zweite*r Erziehungsberechtigte*r: Unterschrift'],
		['mediaPhoto', 'Bildnutzung: als Foto'],
		['mediaVideo', 'Bildnutzung: als Video'],
		['mediaByDmun', 'Bildnutzung: von DMUN erstellt'],
		['mediaByOthers', 'Bildnutzung: von Teilnehmenden erstellt'],
		['mediaInternal', 'Bildnutzung: interne Kommunikation'],
		['mediaDocumentation', 'Bildnutzung: Dokumentation der Teilnahme'],
		['mediaPapers', 'Bildnutzung: Papiere, Berichte und Dokumentation'],
		['mediaPress', 'Bildnutzung: Konferenzpresse'],
		['mediaWebsite', 'Bildnutzung: Internetseiten und Online-Galerie'],
		['mediaSocial', 'Bildnutzung: soziale Netzwerke'],
		['mediaSearch', 'Bildnutzung: Suchmaschinen'],
		['mediaAdvertising', 'Bildnutzung: Werbung und Berichterstattung'],
		['mediaPlaceDate', 'Bildnutzung: Ort und Datum'],
		['mediaSignature', 'Bildnutzung: Unterschrift'],
		['mediaGuardian1Name', 'Bildnutzung, erste*r Erziehungsberechtigte*r: Name'],
		['mediaGuardian2Name', 'Bildnutzung, zweite*r Erziehungsberechtigte*r: Name'],
		['mediaGuardianPlaceDate', 'Bildnutzung, Erziehungsberechtigte: Ort und Datum'],
		['mediaGuardian1Signature', 'Bildnutzung, erste*r Erziehungsberechtigte*r: Unterschrift'],
		['mediaGuardian2Signature', 'Bildnutzung, zweite*r Erziehungsberechtigte*r: Unterschrift']
	] as const
).map(([key, label], i) => ({ key, n: 16 + i, label, values: READING }));

const text = (value: string): GuideNode => ({ type: 'text', text: value });
const choice = ({ n, label, values }: { n: number; label: string; values: Values }): GuideNode => ({
	type: 'documentField',
	attrs: {
		fieldId: paperRecordFieldId(n),
		fieldType: 'choice',
		label,
		required: false,
		multiple: false,
		options: values.map(([, optionLabel], option) => ({
			optionId: paperRecordOptionId({ field: n, option }),
			label: optionLabel
		}))
	}
});
const heading = (title: string): GuideNode => ({
	type: 'heading',
	attrs: { level: 2 },
	content: [text(title)]
});

export const PAPER_RECORD_CONTENT: DocumentContent = parseDocumentContent({
	type: 'doc',
	content: [
		{
			type: 'paragraph',
			content: [
				text(
					'Was DELEGATOR zur Anmeldung auf Papier festgehalten hat, bevor die Anmeldeunterlagen in die App kamen. In der App unterschreibt es niemand: Wessen Anmeldung auf Papier vollständig war, hat eine Unterschrift „auf Papier“, deren Antworten diese Werte sind; bei allen anderen sind die Werte gespeichert, bis das Team die Unterschrift auf Papier einträgt. Felder ohne Antwort waren nicht festgehalten.'
				)
			]
		},
		heading('Status'),
		...PAPER_RECORD_STATUSES.map(choice),
		choice(PAPER_RECORD_PHOTO),
		heading('Vom Scan gelesen'),
		...PAPER_RECORD_READINGS.map(choice)
	]
});

/** The option a recorded value answers a field with. */
export function paperRecordAnswer({
	field,
	value
}: {
	field: { n: number; values: Values };
	value: string;
}): string | undefined {
	const option = field.values.findIndex(([candidate]) => candidate === value);
	return option < 0 ? undefined : paperRecordOptionId({ field: field.n, option });
}
