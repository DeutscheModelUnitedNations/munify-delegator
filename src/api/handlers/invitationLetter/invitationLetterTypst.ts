import {
	escapeTypstString,
	escapeTypstText,
	typstLogoImage,
	typstPreamble,
	type TypstBrand,
	type TypstLogo
} from '#lib/helpers/typstTemplate';
import { LETTERHEAD_FOOTER, type LetterText } from './invitationLetterText';

/** The conference's logo in the head, DMUN's own in the letterhead footer. */
export type LetterBranding = {
	brand: TypstBrand;
	lang: string;
	logo?: TypstLogo;
	footerLogo?: TypstLogo;
};

/**
 * The QR code next to the source, its side and white border in millimetres, and the check its
 * caption links to.
 */
export type LetterQr = { path: string; sideMm: number; quietMm: number; link: string };

const text = (value: string) => escapeTypstText(value);

/** A paragraph the team may have written, its single line breaks kept. */
const paragraph = (value: string) => value.split(/\n/).map(text).join(' \\\n');

/** DMUN's letterhead footer: the mark, the association's data, and the page. */
function letterheadFooter(logo: TypstLogo | undefined) {
	const [name = '', ...rest] = LETTERHEAD_FOOTER;
	const mark = logo ? `image("${escapeTypstString(logo.path)}", height: 12mm)` : '[]';
	return `[#set text(size: 7pt, fill: dmun-muted)
  #set par(leading: 0.5em, justify: false)
  #grid(columns: (auto, 1fr, auto), column-gutter: 4mm,
    align(horizon, ${mark}),
    align(horizon)[#text(size: 8pt, fill: black)[${text(name)}] \\
     #v(1mm)
     ${rest.map(text).join(' \\\n     ')}],
    align(bottom, counter(page).display("1 / 1", both: true)))
]`;
}

/** Lines as one Typst content block; an empty line leaves a gap. */
const lines = (values: readonly string[]) =>
	values.map((line) => (line ? text(line) : '#box(height: 0.3em)')).join(' \\\n');

function peopleTable(table: LetterText['table']) {
	const header = table.headers.map((cell) => `[*${text(cell)}*]`).join(', ');
	// without roles the birthday takes the rest of the width, staying near the names
	const columns = table.headers.length > 2 ? '(1fr, auto, 1.5fr)' : '(1fr, 1.5fr)';
	const rows = table.rows.flatMap((row) => row.map((cell) => `[${text(cell)}]`)).join(', ');
	return `#block(above: 12pt, below: 14pt)[#set par(justify: false)
#set text(size: 10pt)
#table(
  columns: ${columns},
  stroke: none,
  fill: (col, row) => if row == 0 { dmun-tint } else { none },
  inset: (x: 6pt, y: 4.5pt),
  ${header},
  ${rows}
)]`;
}

/**
 * The window envelope's field (DIN 5008, form B): the return line above the recipient, sized so
 * the address shows in a DL window.
 */
function addressField(letter: LetterText) {
	return `block(width: 85mm, height: 45mm)[
  #text(size: 7pt, fill: dmun-muted)[${text(letter.returnLine)}]
  #v(2mm)
  #set par(leading: 0.5em, justify: false)
  ${lines(letter.addressLines)}
]`;
}

/** The sender, and below it place and date, as DIN 5008's information block has them. */
function senderColumn(letter: LetterText) {
	const [first = '', ...rest] = letter.senderLines;
	return `[#set text(size: 9pt)
  #set par(leading: 0.45em, justify: false)
  #text(weight: "bold", fill: dmun-blue)[${text(first)}] \\
  ${lines(rest)}
  #v(3mm)
  ${text(letter.placeDate)}]`;
}

/** How many of the last paragraphs stand beside the QR code, with the closing. */
const PARAGRAPHS_BESIDE_CODE = 2;

/**
 * The last paragraphs, the closing and who signs, beside the QR code. The code sits next to text
 * rather than below it, so the letter usually stays on one page, and the block moves to the next
 * page only as a whole: a signature never stands there alone.
 */
function closingBlock({
	letter,
	paragraphs,
	qr
}: {
	letter: LetterText;
	paragraphs: readonly string[];
	qr: LetterQr;
}) {
	return `#block(breakable: false)[#grid(columns: (1fr, ${qr.sideMm}mm), column-gutter: 8mm,
  [#set par(justify: false)
   ${paragraphs.map(paragraph).join('\n\n')}

   ${text(letter.closing)}
   #v(12mm)
   #set par(leading: 0.45em)
   ${lines(letter.signerLines)}],
  [#set text(size: 7.5pt, fill: dmun-muted)
   #set par(justify: false)
   // the caption lines up with the code's dark edge, not the white border around it
   #stack(spacing: -${qr.quietMm.toFixed(2)}mm + 2.5mm,
     image("${escapeTypstString(qr.path)}", width: ${qr.sideMm}mm),
     pad(x: ${qr.quietMm.toFixed(2)}mm)[#link("${escapeTypstString(qr.link)}")[${text(letter.verifyCaption)}]])]
)]`;
}

/** The letter as Typst source: logo, address field and sender, subject, body, people, closing. */
export function invitationLetterTypst({
	letter,
	branding,
	qr
}: {
	letter: LetterText;
	branding: LetterBranding;
	qr: LetterQr;
}): string {
	const logo = branding.logo ? `#${typstLogoImage({ logo: branding.logo })}` : '';
	const split = Math.max(0, letter.paragraphs.length - PARAGRAPHS_BESIDE_CODE);
	const paragraphs = letter.paragraphs.slice(0, split).map(paragraph).join('\n\n');
	return `${typstPreamble({ brand: branding.brand, lang: branding.lang })}
#set page(paper: "a4", margin: (left: 25mm, right: 20mm, top: 12mm, bottom: 28mm),
  footer-descent: 25%,
  footer: ${letterheadFooter(branding.footerLogo)})
#set par(justify: true)
#set text(size: 10.5pt)

#grid(columns: (1fr, auto), align(left + horizon)[${logo}], align(right + horizon, dmun-stripe()))
#v(6mm)
#grid(columns: (1fr, 62mm), column-gutter: 8mm, ${addressField(letter)}, ${senderColumn(letter)})
#v(2mm)
#text(size: 14pt, weight: "bold", fill: dmun-blue)[${text(letter.subject)}]
#v(3mm)

${text(letter.salutation)}

${text(letter.confirmation)}

${peopleTable(letter.table)}

${paragraphs}

${closingBlock({ letter, paragraphs: letter.paragraphs.slice(split), qr })}
`;
}
