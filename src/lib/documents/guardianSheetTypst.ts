import {
	escapeTypstText as escapeText,
	typstFactBox,
	typstLetterhead,
	typstPreamble,
	type TypstBrand,
	type TypstLogo
} from '#lib/helpers/typstTemplate';
import { shortHash } from './fingerprint';
import { guardianLines, SHEET_BODY_BOTTOM, SHEET_NAME_Y, SHEET_PAGE } from './guardianSheet';

/**
 * A guardian sheet as Typst source (`docs/plans/digital-documents.md`, "Guardian sheet"): the
 * child, then every document their guardians agree to, in full (version, when the child signed
 * it, its text with only the fields guardians approve, marked), then the consent and, on the last
 * page, each guardian's name above where their lines go. Only the last page is signed and sent:
 * marks, code and lines go on it alone, exactly where `./guardianSheet` says
 * (`renderGuardianSheetPdf`), and every page before carries a banner not to print it; Typst only
 * leaves room for them below `SHEET_BODY_BOTTOM`.
 */

export type GuardianSheetLabels = {
	title: string;
	intro: string;
	child: string;
	birthday: string;
	address: string;
	version: string;
	signedAt: string;
	consent: string;
	/** Under the place/date line. */
	placeDate: string;
	/** Under a guardian's signature line, numbered. */
	signature: (number: number) => string;
	guardian: (number: number) => string;
	/** The banner on every page but the last: read it, do not print or send it. */
	readOnly: string;
};

export type GuardianSheetDocument = {
	title: string;
	number: number;
	hash: string;
	signedAt: string;
	/**
	 * The document's text as the child saw it, with only the fields guardians approve: Typst
	 * markup (`guardianDocumentBody`).
	 */
	body: string;
	/** What guardians agree to for this document, where an older document says. */
	guardianText: string | null;
};

export type GuardianSheetInput = {
	brand: TypstBrand;
	/** The conference's logo next to the source (`typstBrandingOf`). */
	logo?: TypstLogo;
	lang: string;
	labels: GuardianSheetLabels;
	conference: string;
	child: { name: string; birthday: string; address: string };
	documents: GuardianSheetDocument[];
	/** One or two names, in the order of their columns. */
	guardians: string[];
};

const mm = (value: number) => `${value}mm`;

function documentBlock({
	document,
	labels
}: {
	document: GuardianSheetDocument;
	labels: GuardianSheetLabels;
}) {
	const meta = [
		`${labels.version} ${document.number} · ${shortHash(document.hash)}`,
		`${labels.signedAt} ${document.signedAt}`
	]
		.map(escapeText)
		.join(' · ');
	const own = document.guardianText ? `\n\n${escapeText(document.guardianText)}` : '';
	return `#heading(level: 2)[${escapeText(document.title)}]
#text(size: 8.5pt, fill: dmun-muted)[${meta}]

${document.body}${own}`;
}

/** The names and the labels under the lines, placed on the last page where the lines are drawn. */
function signatureBlock(input: GuardianSheetInput) {
	const { labels } = input;
	return guardianLines(input.guardians.length)
		.map(({ guardianIndex, x, width, placeDateY, signatureY }) => {
			const number = guardianIndex + 1;
			const name = input.guardians[guardianIndex] ?? '';
			const at = (y: number, body: string) =>
				`place(top + left, dx: ${mm(x)}, dy: ${mm(y)}, block(width: ${mm(width)})[${body}])`;
			return [
				at(
					SHEET_NAME_Y,
					`#text(size: 8.5pt, fill: dmun-muted)[${escapeText(labels.guardian(number))}] \\ #text(weight: "bold")[${escapeText(name)}]`
				),
				at(placeDateY + 1.2, `#text(size: 8pt, fill: dmun-muted)[${escapeText(labels.placeDate)}]`),
				at(
					signatureY + 1.2,
					`#text(size: 8pt, fill: dmun-muted)[${escapeText(labels.signature(number))}]`
				)
			].join('\n    ');
		})
		.join('\n    ');
}

export function guardianSheetToTypst(input: GuardianSheetInput) {
	const { labels } = input;
	const facts = [
		{ label: labels.child, value: input.child.name },
		{ label: labels.birthday, value: input.child.birthday },
		{ label: labels.address, value: input.child.address }
	];
	return `${typstPreamble({ brand: input.brand, lang: input.lang })}
#set text(size: 10pt)
#set page(
  paper: "a4",
  margin: (x: 22mm, top: 26mm, bottom: ${mm(SHEET_PAGE.height - SHEET_BODY_BOTTOM)}),
  // only the last page is signed and sent; the ones before say so
  header: locate(loc => if loc.page() < counter(page).final(loc).first() {
    block(width: 100%, fill: rgb("#F5A524"), inset: (x: 10pt, y: 6pt), radius: 3pt)[#text(size: 9pt, weight: "bold", fill: black)[${escapeText(input.labels.readOnly)}]]
  }),
  foreground: locate(loc => if loc.page() == counter(page).final(loc).first() {
    ${signatureBlock(input)}
  })
)

${typstLetterhead({ logo: input.logo, lines: [`#strong[${escapeText(input.conference)}]`], gap: 14 })}
#v(10pt)
#heading(level: 1)[${escapeText(labels.title)}]

${escapeText(labels.intro)}

${typstFactBox(facts)}

${input.documents.map((document) => documentBlock({ document, labels })).join('\n\n')}

#v(6pt)
#text(weight: "bold")[${escapeText(labels.consent)}]
`;
}
