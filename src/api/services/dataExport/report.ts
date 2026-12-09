import {
	escapeTypstString,
	escapeTypstText,
	typstFactBox,
	typstFooter,
	typstPreamble
} from '#lib/helpers/typstTemplate';
import type { ExportedRows } from './collect';

/**
 * The readable part of a data export: a PDF in DMUN's corporate design (`#lib/helpers/typstTemplate`)
 * with what an answer to an Art. 15 request has to say (purposes, recipients, retention, rights, …,
 * Art. 15(1) a–h), what the archive holds, and every exported row as labelled fields. `data.json`
 * in the same archive is the complete, machine-readable copy; long structured values (a paper's
 * text) point there.
 */

/** The texts of the report, in the language the export was asked for. */
export interface ReportLabels {
	title: string;
	intro: string;
	facts: { label: string; value: string }[];
	contentsHeading: string;
	contents: string[];
	pseudonymsNote: string;
	/** The Art. 15(1) a–h information, each a heading and its text. */
	information: { heading: string; text: string }[];
	privacyPolicy?: { label: string; url: string };
	identityProviderHeading: string;
	identityProviderText: string;
	dataHeading: string;
	noData: string;
	filesHeading: string;
	noFiles: string;
	/** How a value that only `data.json` shows in full reads. */
	seeJson: string;
	yes: string;
	no: string;
	/** "Row 3 of 12" */
	row: (number: number, total: number) => string;
	/** That a table has more rows than the report lists. */
	moreRows: (count: number) => string;
	footer: string;
}

/** Rows of one table the report lists; the rest are in `data.json`. */
export const MAX_REPORT_ROWS = 300;
/** A structured value longer than this as JSON points to `data.json`. */
const MAX_INLINE_JSON = 300;

/**
 * A value as plain text: times in `locale` (German time), calendar days as days, structured values
 * short or referenced.
 */
export function formatValue({
	value,
	locale,
	labels
}: {
	value: unknown;
	locale: string;
	labels: Pick<ReportLabels, 'seeJson' | 'yes' | 'no'>;
}): string {
	if (value === null || value === undefined) return '–';
	if (value instanceof Date) {
		// a calendar day (a birthday) is stored as UTC midnight: the day, not a time
		if (value.getTime() % (24 * 60 * 60 * 1000) === 0) {
			return value.toLocaleDateString(locale, { dateStyle: 'medium', timeZone: 'UTC' });
		}
		return value.toLocaleString(locale, {
			dateStyle: 'medium',
			timeStyle: 'short',
			timeZone: 'Europe/Berlin'
		});
	}
	if (typeof value === 'boolean') return value ? labels.yes : labels.no;
	if (typeof value === 'string') return value;
	if (typeof value === 'number' || typeof value === 'bigint') return String(value);
	if (Array.isArray(value) && value.every((item) => typeof item === 'string')) {
		return value.join(', ');
	}
	const json = JSON.stringify(value);
	return json.length <= MAX_INLINE_JSON ? json : labels.seeJson;
}

/** Plain text as Typst markup, its line breaks kept. */
function text(value: string) {
	return value
		.split(/\r?\n/)
		.map((line) => escapeTypstText(line))
		.join(' #linebreak() ');
}

function rowBlock({
	row,
	heading,
	locale,
	labels
}: {
	row: Record<string, unknown>;
	heading: string;
	locale: string;
	labels: ReportLabels;
}) {
	const cells = Object.entries(row)
		.map(
			([field, value]) =>
				`[#text(size: 9pt, fill: dmun-muted)[${escapeTypstText(field)}]], [#text(size: 9.5pt)[${text(formatValue({ value, locale, labels }))}]]`
		)
		.join(', ');
	return `#block(fill: dmun-tint, width: 100%, inset: (x: 10pt, y: 8pt), breakable: true)[
#text(size: 9pt, weight: "bold")[${escapeTypstText(heading)}]
#grid(columns: (auto, 1fr), column-gutter: 12pt, row-gutter: 5pt, ${cells})
]`;
}

/** One table: its heading, at most `MAX_REPORT_ROWS` rows, and how many more `data.json` holds. */
function tableSection({
	title,
	rows,
	locale,
	labels
}: {
	title: string;
	rows: ExportedRows;
	locale: string;
	labels: ReportLabels;
}) {
	const listed = rows.slice(0, MAX_REPORT_ROWS);
	const blocks = listed
		.map((row, index) =>
			rowBlock({ row, heading: labels.row(index + 1, rows.length), locale, labels })
		)
		.join('\n');
	const more =
		rows.length > listed.length
			? `\n\n#text(size: 9.5pt, style: "italic")[${text(labels.moreRows(rows.length - listed.length))}]`
			: '';
	return `== ${text(title)}\n\n${blocks}${more}`;
}

/** The first part: title, facts, what the archive holds and the Art. 15(1) information. */
function introduction(labels: ReportLabels) {
	const information = labels.information
		.map(({ heading, text: body }) => `=== ${text(heading)}\n\n${text(body)}`)
		.join('\n\n');
	const privacyPolicy = labels.privacyPolicy
		? `\n\n${text(labels.privacyPolicy.label)}: #link("${escapeTypstString(labels.privacyPolicy.url)}")`
		: '';
	return `= ${text(labels.title)}

${text(labels.intro)}

${typstFactBox(labels.facts)}

== ${text(labels.contentsHeading)}

${labels.contents.map((item) => `- ${text(item)}`).join('\n')}

${text(labels.pseudonymsNote)}

${information}${privacyPolicy}

== ${text(labels.identityProviderHeading)}

${text(labels.identityProviderText)}`;
}

/** The report's Typst source. */
export function dataExportReportTypst({
	labels,
	lang,
	locale,
	tables,
	files
}: {
	labels: ReportLabels;
	/** Typst's `lang` (`de`, `en`). */
	lang: string;
	/** The locale dates are written in. */
	locale: string;
	tables: { title: string; rows: ExportedRows }[];
	/** The files in the archive, by their path in it. */
	files: string[];
}): string {
	const data =
		tables.length === 0
			? text(labels.noData)
			: tables.map((table) => tableSection({ ...table, locale, labels })).join('\n\n');
	const fileList =
		files.length === 0 ? text(labels.noFiles) : files.map((file) => `- ${text(file)}`).join('\n');

	return `${typstPreamble({ brand: 'dmun', lang })}
#set page(paper: "a4", margin: (x: 22mm, top: 22mm, bottom: 28mm),
  footer: ${typstFooter({ left: text(labels.footer) })})

${introduction(labels)}

#pagebreak()
= ${text(labels.dataHeading)}

${data}

== ${text(labels.filesHeading)}

${fileList}
`;
}
