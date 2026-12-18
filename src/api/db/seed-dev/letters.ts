import { LETTER_KINDS, type LetterKind } from '#lib/helpers/letterKinds';
import type { ConferenceSeed } from './context';

/**
 * The conference's own German texts for its letters (`letter_template`), worded like the letters
 * DMUN sends, so the letter dialog opens on a template in German and on the generated text in
 * English.
 */

/** What every letter says about the conference, as DMUN's own letters put it. */
const ABOUT = [
	'{longTitle} ist eine simulierte UN-Konferenz für Schüler*innen, die vom {start} bis zum {end} in {place} stattfindet. Etwa {participants} Schüler*innen zwischen {minAge} und {maxAge} Jahren aus dem In- und Ausland schlüpfen dabei in die Rolle von Diplomat*innen, diskutieren in simulierten Gremien der Vereinten Nationen (darunter {committees}) über weltpolitische Ereignisse und vertreten die Interessen ihres jeweiligen Landes. Zudem simuliert ein Zeitungsteam die Arbeit der internationalen Presse und berichtet über das Geschehen auf der Konferenz.',
	'Die Veranstaltung wird ehrenamtlich von {organisation} organisiert und durchgeführt.'
];

const QUESTIONS =
	'Weitere Informationen zum Projekt finden Sie unter {website}. Für Ihre Fragen stehe ich gern zur Verfügung.';

const TEMPLATES: Record<LetterKind, string[]> = {
	INVITATION: [
		...ABOUT,
		'Wir sind sehr erfreut, Sie für den Zeitraum der Konferenz nach {place} einladen zu dürfen, und freuen uns schon darauf, Sie persönlich begrüßen zu können.',
		QUESTIONS
	],
	REGISTRATION_CONFIRMATION: [
		...ABOUT,
		'Die Konferenz ist eine außerschulische Bildungsveranstaltung. Sie fördert politische Bildung, das Verständnis internationaler Zusammenhänge, Fremdsprachenkenntnisse sowie das freie Sprechen und Verhandeln. Diese Bestätigung dient zur Vorlage bei Stiftungen, Stipendiengebern und anderen Stellen.',
		QUESTIONS
	],
	EXEMPTION_REQUEST: [
		...ABOUT,
		'Die Teilnahme an {conference} ist eine außerschulische Bildungsveranstaltung. Die Schüler*innen bereiten sich über Wochen auf ihre Rolle vor, setzen sich mit aktuellen internationalen Konflikten auseinander und üben, ihre Positionen frei vorzutragen und tragfähige Kompromisse zu finden. Wir würden uns daher sehr freuen, wenn Sie den genannten Personen die Teilnahme durch eine Freistellung vom Unterricht ermöglichen.',
		QUESTIONS
	]
};

/** The German templates of every kind of letter, for the conferences seeded with mails. */
export function addLetterTemplates(cs: ConferenceSeed) {
	if (!cs.plan.with.emails) return;
	for (const kind of LETTER_KINDS) {
		cs.batch.letterTemplate.push({
			id: cs.rowId(`letter-template-${kind}-de`),
			conferenceId: cs.id,
			kind,
			locale: 'de',
			body: TEMPLATES[kind].join('\n\n')
		});
	}
}
