import type { GuideNode } from '#lib/guide/document';
import type { Condition } from '#lib/documents/conditions';
import type { DocumentContent, DocumentKind, DocumentPlaceholder } from '#lib/documents/schema';
import type { FieldMeaning } from '#lib/documents/meanings';
import type { ParticipationKind } from '#lib/documents/conditions';

/**
 * The global application documents, written from DMUN's paper documents
 * (`seed-data/templates/*.pdf`): the dev seed inserts them, and the release that converts the
 * postal registration starts every conference from them. Conference-specific values (name, dates,
 * fee, bank account) are placeholders. Ids are fixed, so links between the templates and field ids
 * stay the same wherever they are inserted.
 */

export const TEMPLATE_ID = {
	contract: 'd0c00000-0000-4000-8000-000000000001',
	media: 'd0c00000-0000-4000-8000-000000000002',
	terms: 'd0c00000-0000-4000-8000-000000000003',
	privacy: 'd0c00000-0000-4000-8000-000000000004'
} as const;

const id = (n: number) => `d0c10000-0000-4000-8000-${String(n).padStart(12, '0')}`;

export const TEMPLATE_FIELD_ID = {
	termsAccepted: id(1),
	mediaPhoto: id(10),
	mediaVideo: id(11),
	mediaByDmun: id(12),
	mediaByOthers: id(13),
	mediaInternal: id(20),
	mediaDocumentation: id(21),
	mediaPapers: id(22),
	mediaPress: id(23),
	mediaWebsite: id(24),
	mediaSocial: id(25),
	mediaSearch: id(26),
	mediaAdvertising: id(27)
} as const;

const SECTION_ID = {
	contractDetails: id(100),
	contractTerms: id(101),
	mediaForms: id(110),
	mediaPurposes: id(111),
	mediaRevocation: id(112)
} as const;

type Inline = string | GuideNode;

const text = (value: string): GuideNode => ({ type: 'text', text: value });
const bold = (value: string): GuideNode => ({
	type: 'text',
	text: value,
	marks: [{ type: 'bold' }]
});
const href = ({ label, url }: { label: string; url: string }): GuideNode => ({
	type: 'text',
	text: label,
	marks: [{ type: 'link', attrs: { href: url } }]
});
const ph = (name: DocumentPlaceholder): GuideNode => ({ type: 'placeholder', attrs: { name } });
const docLink = ({ documentId, label }: { documentId: string; label: string }): GuideNode => ({
	type: 'documentLink',
	attrs: { documentId, label }
});

const p = (...parts: Inline[]): GuideNode => ({
	type: 'paragraph',
	content: parts.map((part) => (typeof part === 'string' ? text(part) : part))
});
const h = (title: string): GuideNode => ({
	type: 'heading',
	attrs: { level: 2 },
	content: [text(title)]
});

function section({
	sectionId,
	title,
	condition,
	content
}: {
	sectionId: string;
	title: string;
	condition?: Condition;
	content: GuideNode[];
}): GuideNode {
	return {
		type: 'documentSection',
		attrs: { sectionId, title, ...(condition ? { condition } : {}) },
		content
	};
}

function checkbox({
	fieldId,
	label,
	meaning,
	required = false
}: {
	fieldId: string;
	label: string;
	meaning: FieldMeaning;
	required?: boolean;
}): GuideNode {
	return {
		type: 'documentField',
		attrs: { fieldId, fieldType: 'checkbox', label, required, consent: required, meaning }
	};
}

const doc = (...content: GuideNode[]): DocumentContent => ({ type: 'doc', content });

const PRIVACY_URL = 'https://www.dmun.de/pages/datenschutz';

export type DocumentTemplateSeed = {
	id: string;
	title: string;
	kind: DocumentKind;
	audience: ParticipationKind[];
	needsGuardianSignature: boolean;
	guardianCount: number;
	guardianText: string | null;
	sortOrder: number;
	content: DocumentContent;
};

const contract: DocumentTemplateSeed = {
	id: TEMPLATE_ID.contract,
	title: 'Verbindliche Anmeldung',
	kind: 'SIGNED',
	audience: ['DELEGATE', 'SINGLE', 'SUPERVISOR'],
	needsGuardianSignature: true,
	guardianCount: 2,
	guardianText:
		'Hiermit stimmen wir bzw. stimme ich als gesetzliche Vertretung nach §§ 1626, 1629 BGB der Teilnahme der oben genannten Person an der Konferenz zu. Die Vertragsbedingungen haben wir bzw. habe ich zur Kenntnis genommen.',
	sortOrder: 0,
	content: doc(
		section({
			sectionId: SECTION_ID.contractDetails,
			title: 'Anmeldung',
			content: [
				p(
					'Verbindliche Anmeldung von ',
					ph('Name'),
					', geboren am ',
					ph('Geburtsdatum'),
					', wohnhaft ',
					ph('Adresse'),
					', zu ',
					ph('Konferenz'),
					'.'
				),
				p(
					'Mit meiner Unterschrift bestätige ich, alle Angaben in diesem Anmeldeformular sowie der ergänzenden Online-Anmeldung wahrheitsgemäß getätigt zu haben. Ich bestätige weiter, binnen zwei Wochen nach Erhalt der Bestätigung meiner Anmeldung die Teilnahmegebühr in Höhe von ',
					ph('Gebühr'),
					' zu überweisen. Dafür generiere ich mir im Anmeldeportal eine Überweisungsreferenz und sende den Beitrag an das folgende Konto:'
				),
				p(ph('Bankverbindung')),
				p('Verwendungszweck: die Überweisungsreferenz aus dem Anmeldeportal.')
			]
		}),
		section({
			sectionId: SECTION_ID.contractTerms,
			title: 'Vertragsbedingungen',
			content: [
				p(
					'Die ',
					docLink({ documentId: TEMPLATE_ID.terms, label: 'Vertragsbedingungen' }),
					' und die ',
					docLink({ documentId: TEMPLATE_ID.privacy, label: 'Datenschutzhinweise' }),
					' habe ich zur Kenntnis genommen. Mit meiner Unterschrift stimme ich den Vertragsbedingungen zu und melde mich hiermit verbindlich zu ',
					ph('Konferenz'),
					' an.'
				),
				checkbox({
					fieldId: TEMPLATE_FIELD_ID.termsAccepted,
					label: 'Ich habe die Vertragsbedingungen gelesen und akzeptiere sie.',
					meaning: 'termsAccepted',
					required: true
				})
			]
		})
	)
};

const media: DocumentTemplateSeed = {
	id: TEMPLATE_ID.media,
	title: 'Einwilligung Bildnutzung',
	kind: 'SIGNED',
	audience: ['DELEGATE', 'SINGLE', 'SUPERVISOR'],
	needsGuardianSignature: true,
	guardianCount: 2,
	guardianText:
		'Wir bestätigen bzw. ich bestätige, die gesetzliche Vertretung der oben genannten Person zu sein, und stimmen bzw. stimme ihrer Einwilligung in die Bildnutzung zu.',
	sortOrder: 1,
	content: doc(
		p(
			bold('Einwilligung'),
			' in die Verwendung meines Vor- und Nachnamens und Bildnisses in Video oder als Foto durch Deutsche Model United Nations e. V. (DMUN) als Trägerverein von ',
			ph('Konferenz'),
			'.'
		),
		p(
			'Ich, ',
			ph('Name'),
			', geboren am ',
			ph('Geburtsdatum'),
			', wohnhaft ',
			ph('Adresse'),
			', willige ein, dass DMUN meinen Vor- und Nachnamen sowie mein Bildnis in folgender Form verwendet:'
		),
		section({
			sectionId: SECTION_ID.mediaForms,
			title: 'Form',
			content: [
				checkbox({
					fieldId: TEMPLATE_FIELD_ID.mediaPhoto,
					label: 'als Foto (Lichtbild)',
					meaning: 'mediaPhoto'
				}),
				checkbox({
					fieldId: TEMPLATE_FIELD_ID.mediaVideo,
					label: 'als Video oder Videosequenz (Abfolge von Videobildern)',
					meaning: 'mediaVideo'
				}),
				checkbox({
					fieldId: TEMPLATE_FIELD_ID.mediaByDmun,
					label: 'das DMUN erstellt oder erstellen lassen hat',
					meaning: 'mediaByDmun'
				}),
				checkbox({
					fieldId: TEMPLATE_FIELD_ID.mediaByOthers,
					label: 'das ich oder andere Teilnehmende erstellt und DMUN zur Verfügung gestellt haben',
					meaning: 'mediaByOthers'
				}),
				p(
					'Soweit sich aus dem Foto oder Video Hinweise auf meine ethnische Herkunft, Religion oder Gesundheit ergeben (z. B. Hautfarbe, Kopfbedeckung, Brille), bezieht sich meine Einwilligung auch auf diese Angaben.'
				),
				p(
					'Die Einwilligung ist freiwillig. Ich kann sie ohne Angabe von Gründen verweigern, ohne dass mir dadurch Nachteile entstehen.'
				),
				p(
					'Meine Einwilligung umfasst, dass DMUN das Foto oder Video mit meinem Bildnis im Original oder in bearbeiteter Form inhaltlich, zeitlich und räumlich unbeschränkt verarbeiten, speichern, nutzen, bearbeiten, weiterentwickeln, veröffentlichen, vervielfältigen, verbreiten, verwerten, öffentlich vorführen oder wiedergeben oder öffentlich auch zum wiederholten Abruf zur Verfügung stellen darf. Diese Berechtigung bezieht sich auch auf alle akustischen, sprachlichen oder visuellen Darstellungsformen.'
				)
			]
		}),
		section({
			sectionId: SECTION_ID.mediaPurposes,
			title: 'Zwecke',
			content: [
				p(
					'Die Nutzung meines Vor- und Nachnamens und Bildnisses darf zu folgenden Zwecken erfolgen:'
				),
				checkbox({
					fieldId: TEMPLATE_FIELD_ID.mediaInternal,
					label:
						'zur internen Kommunikation innerhalb der DMUN-Teams und mit anderen Teilnehmenden über Videokonferenzen oder Software zur Zusammenarbeit (Google Drive, Slack)',
					meaning: 'mediaInternal'
				}),
				checkbox({
					fieldId: TEMPLATE_FIELD_ID.mediaDocumentation,
					label: 'zur Dokumentation meiner Teilnahme an einer DMUN-Veranstaltung (auch online)',
					meaning: 'mediaDocumentation'
				}),
				checkbox({
					fieldId: TEMPLATE_FIELD_ID.mediaPapers,
					label:
						'zur Veröffentlichung in Positions- und Arbeitspapieren, Gremienberichten und Dokumentation',
					meaning: 'mediaPapers'
				}),
				checkbox({
					fieldId: TEMPLATE_FIELD_ID.mediaPress,
					label: 'zur Berichterstattung auf DMUN-Veranstaltungen (Konferenzpresse)',
					meaning: 'mediaPress'
				}),
				checkbox({
					fieldId: TEMPLATE_FIELD_ID.mediaWebsite,
					label:
						'zur Darstellung und Veröffentlichung auf den Internetseiten von DMUN einschließlich MUNBW und MUN-SH sowie der öffentlichen Online-Galerie von DMUN',
					meaning: 'mediaWebsite'
				}),
				checkbox({
					fieldId: TEMPLATE_FIELD_ID.mediaSocial,
					label: 'zur Darstellung in Profilen von DMUN in sozialen Netzwerken (YouTube, Instagram)',
					meaning: 'mediaSocial'
				}),
				checkbox({
					fieldId: TEMPLATE_FIELD_ID.mediaSearch,
					label: 'zur Darstellung bei Einträgen in Suchmaschinen',
					meaning: 'mediaSearch'
				}),
				checkbox({
					fieldId: TEMPLATE_FIELD_ID.mediaAdvertising,
					label:
						'zur Darstellung in internetbasierter, digitaler oder gedruckter Eigen- oder Fremdwerbung oder medialen Berichterstattung von DMUN, online oder als Druckwerk',
					meaning: 'mediaAdvertising'
				}),
				p(
					'Bei Videos (insbesondere Tanzvideos auf den Konferenzen): Sofern ich bei der Teilnahme am Video ausübende*r Künstler*in bin, räume ich DMUN hiermit das Recht ein, dieses unter Verwendung meiner Darbietung auf eine Nutzungsart zu nutzen, die Kunstschaffenden nach dem Gesetz vorbehalten ist (§§ 77, 78 UrhG). Dies betrifft insbesondere das Recht zur Aufnahme der Darbietung, deren Nutzung, Vervielfältigung, Bearbeitung, Verbreitung, öffentliche Zugänglich- und Wahrnehmbarmachung. Die Befugnisse sind unentgeltlich. Sie gelten für alle bekannten und unbekannten Nutzungsarten. Ein Verkauf meines Bildnisses ist nicht erlaubt.'
				)
			]
		}),
		section({
			sectionId: SECTION_ID.mediaRevocation,
			title: 'Widerruf',
			content: [
				p(
					'Ich habe das Recht, meine Einwilligung jederzeit mit Wirkung für die Zukunft zu widerrufen. Dabei bleibt die Rechtmäßigkeit der aufgrund der Einwilligung bis zum Widerruf erfolgten Verarbeitung unberührt. Für den Widerruf reicht eine einfache, formlose Erklärung an DMUN. Bis zum Widerruf bleibt meine Einwilligung wirksam.'
				),
				p(
					'Es gelten die ',
					docLink({ documentId: TEMPLATE_ID.privacy, label: 'Datenschutzhinweise' }),
					'.'
				)
			]
		})
	)
};

const paragraphs = (...texts: string[]) => texts.map((value) => p(value));

const terms: DocumentTemplateSeed = {
	id: TEMPLATE_ID.terms,
	title: 'Vertragsbedingungen',
	kind: 'REFERENCE',
	audience: [],
	needsGuardianSignature: false,
	guardianCount: 2,
	guardianText: null,
	sortOrder: 2,
	content: doc(
		p('Vertragsbedingungen für die Teilnahme an ', ph('Konferenz')),
		h('§ 1 – Vertragsparteien'),
		...paragraphs(
			'Vertragsparteien sind',
			'1. Deutsche Model United Nations (DMUN) e. V., der Trägerverein der Konferenz – Birkenweg 1, D-24235 Laboe –, vertreten durch den Vorstand, sowie',
			'2. die*der Konferenz-Teilnehmende, ggf. gesetzlich vertreten gemäß §§ 1626, 1629 BGB.'
		),
		h('§ 2 – Vertragsgegenstand'),
		...paragraphs(
			'(I) Mit Zustandekommen des Vertrags schuldet DMUN e. V. das Bemühen um die Organisation der UN-Simulationskonferenz. Dies umfasst 1. die Organisation und inhaltliche Betreuung während der Konferenz; 2. die Möglichkeit zur Teilnahme an allen von der Konferenz angebotenen Veranstaltungen vor, während und nach der Konferenz; 3. die Organisation und teilweise Bereitstellung von Verpflegung während der Sitzungstage in der von DMUN e. V. organisierten Art und Weise.',
			'(II) Die folgenden Bestimmungen gelten für alle im Rahmen der Konferenz durchgeführten Veranstaltungen vor, während und nach der Sitzungswoche. Dies umfasst sowohl in Präsenz als auch online durchgeführte Veranstaltungsteile.',
			'(III) Die Konferenz und die im Rahmen der Konferenz angebotenen Veranstaltungen können ganz oder teilweise online stattfinden. Die*der Teilnehmende hat keinen Anspruch auf eine Teilnahme an den Präsenz-Veranstaltungsteilen, wenn dafür eine Teilnahme an gleichwertigen Online-Veranstaltungsteilen ermöglicht wird.'
		),
		h('§ 3 – Teilnahmegebühr'),
		...paragraphs(
			'(I) Die*der Teilnehmende verpflichtet sich zur fristgerechten Entrichtung der Teilnahmegebühr. Die*der Teilnehmende ist selbst für die Organisation und Bezahlung von Anreise, Unterkünften sowie der nicht abgedeckten Verpflegung verantwortlich. Die gesetzlichen Vertreter*innen genehmigen dies für die Zeit der Veranstaltung.',
			'(II) Die*der Teilnehmende ist weiterhin selbst für die Bereitstellung von technischen Geräten, die für die Teilnahme an Online-Veranstaltungsteilen benötigt werden, sowie für die Erfüllung der technischen Voraussetzungen verantwortlich.',
			'(III) Jede*r Teilnehmende hat für einen ausreichenden Versicherungsschutz während der Konferenz selbst zu sorgen.'
		),
		h('§ 4 – Verhaltensregeln'),
		...paragraphs(
			'Die*der Teilnehmende verpflichtet sich zur Befolgung der jeweiligen Hausordnungen und Auflagen in den Tagungs- und Veranstaltungsgebäuden sowie zur Einhaltung weiterer Verhaltensregeln, die ggf. über die Website der Konferenz oder direkt an die Teilnehmenden kommuniziert werden. Dies umfasst gleichermaßen Verhaltensregeln bei der Teilnahme an Online-Veranstaltungsteilen.'
		),
		h('§ 5 – Abmeldung'),
		...paragraphs(
			'(I) Bei Abmeldung bis zu acht Wochen vor Konferenzbeginn wird die Teilnahmegebühr grundsätzlich nur erstattet, wenn das Organisationsteam eine*n Ersatzteilnehmende*n benennen kann.',
			'(II) Abweichend von Absatz 1 kann die*der Teilnehmende die Erstattung einer geleisteten Teilnahmegebühr verlangen, wenn ihr*sein Nichterscheinen in einem Krankheitsfall begründet ist und das Organisationsteam unter Vorlage eines ärztlichen Attests unverzüglich über den Krankheitsfall informiert worden ist.',
			'(III) Weiterhin kann die Projektleitung der Konferenz einer ganzen oder teilweisen Erstattung der Teilnahmegebühr bei rechtzeitiger Absage in begründeten Ausnahmefällen zustimmen.',
			'(IV) Ist die Teilnahmegebühr nach Absatz 2 oder 3 zu erstatten, beläuft sich die Rückzahlung an die*den Teilnehmende*n bis zwei Wochen vor Konferenzbeginn auf den vollen, bis eine Woche vor Konferenzbeginn auf drei Viertel, bis sieben Tage vor Konferenzbeginn auf den halben Betrag.'
		),
		h('§ 6 – Weisungs- und Ausschlussrecht der Veranstalterin'),
		...paragraphs(
			'(I) Die Teilnehmenden haben Weisungen der Mitglieder des Organisationsteams, des Personals der Tagungsgebäude und, soweit zutreffend, der jeweils betreuenden Lehrkräfte oder Begleitpersonen der*des Teilnehmenden zu befolgen.',
			'(II) Während der Tagungszeiten ist Alkohol verboten. Zudem gilt ein absolutes Rauchverbot für Teilnehmende unter 18 Jahren sowie ein absolutes Rauchverbot in sämtlichen Tagungsgebäuden und den zugehörigen Geländen. Zuwiderhandlungen können den sofortigen Ausschluss von der Konferenz zur Folge haben.',
			'(III) In gewichtigen Fällen kann ein Verstoß gegen die Hausordnung von Unterkünften während der Veranstaltung sowie der Veranstaltungsorte den sofortigen Ausschluss von der Konferenz zur Folge haben.',
			'(IV) Ein Verstoß gegen die in Absatz 1 und 2 aufgeführten Verhaltensregeln kann mit einem Ausschluss von der Konferenz geahndet werden. Der gleiche Ausschluss kann bei Verstößen gegen diplomatische Gepflogenheiten, welche der ernsthaften und ordentlichen Durchführung der Konferenz oder gewichtigen Rechten und Interessen Dritter entgegenstehen, verhängt werden.',
			'(V) Über den Ausschluss entscheidet die Projektleitung der Konferenz.',
			'(VI) Die*der Teilnehmende hat im Falle eines selbstverschuldeten Ausschlusses nach vorstehenden Bestimmungen keinen Anspruch auf Erstattung der Teilnahmegebühr oder sonstiger Kosten und Auslagen.'
		),
		h('§ 7 – Haftungsumfang und Aufsichtspflicht'),
		...paragraphs(
			'(I) DMUN e. V. haftet im Rahmen der gesetzlichen Regelungen für Vorsatz und grobe Fahrlässigkeit seiner Mitglieder während der Veranstaltungen vor, während und nach der Konferenz.',
			'(II) Die Teilnahme erfolgt in eigener Verantwortung und es besteht keine Aufsichtspflicht durch DMUN e. V. oder die Mitglieder des Organisationsteams.',
			'(III) Weder DMUN e. V. noch das Organisationsteam sind verpflichtet zu überprüfen, ob die*der Teilnehmende an Abendveranstaltungen aus jugendschutzrechtlichen Gründen teilnehmen darf. Die gesetzlichen Vertreter*innen genehmigen der*dem Teilnehmenden die Teilnahme an allen Veranstaltungen der Konferenz. Dies gilt auch für eventuell stattfindende Abendveranstaltungen, welche erst nach 24:00 Uhr enden und von denen die Teilnehmenden selbständig zu ihren Unterkünften gelangen müssen.'
		),
		h('§ 8 – Datenschutz'),
		p(
			'DMUN e. V. verpflichtet sich, die gesetzlichen Bestimmungen zum Datenschutz zu befolgen. Insbesondere gilt:'
		),
		p(
			'1. Die*der Teilnehmende bzw. ihre*seine gesetzlichen Vertreter*innen akzeptieren die Datenschutzerklärung für die Registrierung von Teilnehmenden bei der Online-Anmeldung sowie die Datenschutzerklärung für die Teilnahme an Online-Veranstaltungen, die unter ',
			href({ label: PRIVACY_URL, url: PRIVACY_URL }),
			' verfügbar und im Anmeldeportal abrufbar sind.'
		),
		...paragraphs(
			'2. Personenbezogene Daten der*des Teilnehmenden, insbesondere die Anmeldeunterlagen, werden von DMUN e. V. aufbewahrt und gemäß den datenschutzrechtlichen Vorgaben gelöscht, sobald ihre Aufbewahrung nicht mehr erforderlich ist.',
			'3. Die Namen aller Teilnehmenden werden im Zusammenhang mit von ihnen formulierten Positions- und Arbeitspapieren in Gremienübersichten und in der Dokumentation der Konferenz veröffentlicht. Dieser Veröffentlichung stimmen die*der Teilnehmende bzw. ihre*seine gesetzlichen Vertreter*innen zu. Die Namen aller Teilnehmenden sind ferner bei der Teilnahme an digitalen Veranstaltungsteilen anderen Teilnehmenden im Rahmen der genutzten Plattformen zugänglich. Auch dem stimmen die*der Teilnehmende bzw. ihre*seine gesetzlichen Vertreter*innen zu.'
		),
		h('§ 9 – Schlussbestimmungen'),
		...paragraphs(
			'(I) Die Unwirksamkeit einzelner Bestimmungen dieser Vertragsbedingungen berührt ihre Wirksamkeit im Übrigen nicht.',
			// The paper version demands written form (Schriftform) here, which a signature in the
			// app does not meet; DMUN has to confirm this wording (open point in the plan).
			'(II) Die Annahmeerklärung der*des Teilnehmenden erfolgt durch Unterzeichnung im Anmeldeportal; die Zustimmung ihrer*seiner gesetzlichen Vertretung(en) bedarf der Schriftform. Individualabreden, die von diesen Vertragsbedingungen ergänzend oder modifizierend abweichen, bedürfen der Textform.'
		)
	)
};

const privacy: DocumentTemplateSeed = {
	id: TEMPLATE_ID.privacy,
	title: 'Datenschutzhinweise',
	kind: 'REFERENCE',
	audience: [],
	needsGuardianSignature: false,
	guardianCount: 2,
	guardianText: null,
	sortOrder: 3,
	content: doc(
		p(
			'Wie DMUN e. V. personenbezogene Daten von Teilnehmenden verarbeitet, steht in der Datenschutzerklärung unter ',
			href({ label: PRIVACY_URL, url: PRIVACY_URL }),
			'.'
		)
	)
};

export const DOCUMENT_TEMPLATES: readonly DocumentTemplateSeed[] = [
	contract,
	media,
	terms,
	privacy
];
