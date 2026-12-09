import {
	escapeTypstText as escapeText,
	typstFactBox,
	typstLetterhead,
	typstPreamble,
	type TypstBrand,
	type TypstLogo
} from '#lib/helpers/typstTemplate';
import { breakableRuns } from './documentTypst';
import { shortHash } from './fingerprint';
import { typstReferences, type ReferenceDocument } from './referencesTypst';
import {
	SHEET_MARGIN,
	SHEET_PAGE,
	SIGNATURE_BLOCK,
	SIGNATURE_FRAME_HEIGHT,
	SIGNATURE_FRAME_TOP
} from './guardianSheet';

/**
 * A guardian sheet as Typst source (`docs/plans/digital-documents.md`, "Guardian sheet"): the
 * child, then every document their guardians agree to, each in full as the child answered it
 * (version, when the child signed it, its text with every field, the ones guardians approve
 * marked), each ending in its own signature block: per
 * guardian, their name above where their lines go. A block is never split across pages and always
 * stands at the foot of its page, at the same place on every one; the pages with one are signed and
 * sent, every other page carries a banner not to print it. Each block reports where its lines start
 * (`<guardian-signature>`, `signaturePlacementsOf` checks it is that place), and the server draws
 * marks, lines and code of its page there (`renderGuardianSheetPdf`).
 */

export type GuardianSheetLabels = {
	title: string;
	intro: string;
	child: string;
	birthday: string;
	address: string;
	version: string;
	signedAt: string;
	/** Under the place/date line. */
	placeDate: string;
	/** Under a guardian's signature line. */
	signature: string;
	/** Above the document a signature block signs. */
	signatureFor: string;
	/** Under it: who signed it when. */
	childSigned: (signed: { name: string; date: string }) => string;
	guardian: (number: number) => string;
	/** The banner on every page without signature lines: read it, do not print or send it. */
	readOnly: string;
	/** The header of a page with signature lines: sign and send it. */
	signPage: string;
	/** Above the documents the signed ones refer to, at the end. */
	references: string;
};

export type GuardianSheetDocument = {
	/** The conference document, which the code of its signature page names. */
	documentId: string;
	title: string;
	number: number;
	hash: string;
	signedAt: string;
	/**
	 * The document's text as the child saw and answered it, block by block: Typst markup
	 * (`guardianDocumentBlocks`).
	 */
	blocks: string[];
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
	/**
	 * The informational documents the signed ones refer to (terms, privacy notice), in the versions
	 * they pinned: at the end, for reading, without lines.
	 */
	references: ReferenceDocument[];
	/** One or two names, in the order of their columns. */
	guardians: string[];
};

/** The label Typst marks each signature block's lines with, for `typst query`. */
export const SIGNATURE_LABEL = '<guardian-signature>';

const mm = (value: number) => `${value}mm`;

/** The width of the text between the page margins, and what the signature may take along. */
const TEXT_WIDTH = SHEET_PAGE.width - 2 * SHEET_MARGIN.x;
const KEPT_HEIGHT = 200;

/**
 * Keeps the end of a document on the page of its signature, so the signature never stands alone
 * on a page: its last two blocks with it where they fit on a page together, else the last one; a
 * last block taller than that runs as it is and the signature follows right under its end.
 */
const FIT_TO_LINE = `// a guardian's name on one line, smaller where it is long, never wrapping into where their place
// and date are read
#let guardian-name(name, width) = style(styles => {
  let natural = measure(text(size: 11pt, weight: "bold", name), styles).width
  let size = if natural > width { calc.max(6, 11 * (width / natural)) * 1pt } else { 11pt }
  box(width: width, height: ${mm(SIGNATURE_BLOCK.nameHeight)}, clip: true, text(size: size, weight: "bold", name))
})
// a document's title, smaller where it is long, wrapping only below 10 pt
#let fit-title(body) = style(styles => {
  let natural = measure(text(size: 14pt, weight: "bold", body), styles).width
  let room = ${mm(SIGNATURE_BLOCK.info.width)}
  let size = if natural > room { calc.max(10, 14 * (room / natural)) * 1pt } else { 14pt }
  text(size: size, weight: "bold", fill: dmun-blue, body)
})`;

const KEEP_WITH_SIGNATURE = `#let keep-with-signature(tail, signature) = style(styles => {
  let tall(body) = measure(block(width: ${mm(TEXT_WIDTH)}, body), styles).height > ${mm(KEPT_HEIGHT)}
  let joined(items) = items.join(parbreak())
  // measured with an empty block of its height: what it places is to be laid out once, on its page
  let room = block(above: 16pt, height: ${mm(SIGNATURE_FRAME_HEIGHT)})
  if tail.len() == 2 and not tall(joined((..tail, room))) {
    block(breakable: false, joined((..tail, signature)))
  } else if tail.len() >= 1 and not tall(joined((tail.last(), room))) {
    if tail.len() == 2 { tail.first(); parbreak() }
    block(breakable: false, joined((tail.last(), signature)))
  } else {
    joined((..tail, signature))
  }
})`;

/** Content placed at `x`, `y` (millimetres) of the block's fixed part, `width` wide. */
const placed = ({ x, y, width, body }: { x: number; y: number; width: number; body: string }) =>
	`#place(top + left, dx: ${mm(x)}, dy: ${mm(y)}, block(width: ${mm(width)})[${body}])`;

/** Which document the guardians sign here: its title, version and when the child signed it. */
function signatureInfo({
	input,
	document
}: {
	input: GuardianSheetInput;
	document: GuardianSheetDocument;
}) {
	const { labels } = input;
	const version = `${labels.version} ${document.number} · ${shortHash(document.hash)}`;
	return placed({
		x: 0,
		y: 0,
		width: SIGNATURE_BLOCK.info.width,
		// beside the code, level with its top
		// never down into the guardians' names
		body: `#block(height: ${mm(SIGNATURE_BLOCK.nameY - 4)}, clip: true)[#align(top)[
        #set par(leading: 0.7em)
        #block(below: 6pt)[#text(size: 8.5pt, fill: dmun-muted)[${escapeText(labels.signatureFor)}]]
        #block(below: 9pt)[#fit-title[${escapeText(breakableRuns(document.title))}]]
        #text(size: 9.5pt)[${escapeText(version)} \\ ${escapeText(labels.childSigned({ name: input.child.name, date: document.signedAt }))}]
      ]]`
	});
}

/** Each guardian's name, and the labels under the lines, where the server draws the lines. */
function signatureColumns(input: GuardianSheetInput) {
	const { labels } = input;
	return input.guardians
		.slice(0, 2)
		.flatMap((name, index) => {
			const at = (y: number, body: string) =>
				placed({ x: SIGNATURE_BLOCK.columns[index], y, width: SIGNATURE_BLOCK.lineWidth, body });
			const label = (text: string) => `#text(size: 8pt, fill: dmun-muted)[${escapeText(text)}]`;
			return [
				at(SIGNATURE_BLOCK.nameY, label(labels.guardian(index + 1))),
				at(
					SIGNATURE_BLOCK.nameY + SIGNATURE_BLOCK.nameOffset,
					`#guardian-name([${escapeText(name)}], ${mm(SIGNATURE_BLOCK.lineWidth)})`
				),
				at(SIGNATURE_BLOCK.placeDateY + 1.2, label(labels.placeDate)),
				at(SIGNATURE_BLOCK.signatureY + 1.2, label(labels.signature))
			];
		})
		.join('\n    ');
}

/**
 * A document's signature block, a framed box whole on one page: which document it signs, beside
 * the code, then the guardians' columns, in a part of fixed height that reports where it starts.
 * The flow keeps room for it below the text (moving to the next page where the text leaves too
 * little); the frame is placed in that room at the foot of the page (`SIGNATURE_FRAME_TOP`), so the
 * fields a scan reads are where they are on every signature page and its code needs to say nothing
 * of them.
 */
function signatureBlock({
	input,
	document,
	index
}: {
	input: GuardianSheetInput;
	document: GuardianSheetDocument;
	index: number;
}) {
	const frame = `block(breakable: false, width: 100%, stroke: 0.75pt + dmun-muted, radius: 3pt, inset: ${mm(SIGNATURE_BLOCK.inset)})[
    #block(width: 100%, height: ${mm(SIGNATURE_BLOCK.height)})[#locate(loc => [#metadata((document: ${index}, page: loc.page(), y: loc.position().y / 1mm)) ${SIGNATURE_LABEL}])
      ${signatureInfo({ input, document })}
      ${signatureColumns(input)}
    ]
  ]`;
	// Typst 0.10 lays out a `place` that is all a `locate` answers in a loop that never settles,
	// the frame then at the wrong place: an empty element before it anchors it
	return `block(breakable: false, width: 100%, above: 16pt, height: ${mm(SIGNATURE_FRAME_HEIGHT)})[#locate(room => [#metadata(none)#place(top + left, dy: ${mm(SIGNATURE_FRAME_TOP)} - room.position().y, ${frame})])]`;
}

/** A Typst array of the markup `blocks`, each as content. */
const contentArray = (blocks: readonly string[]) =>
	`(${blocks.map((block) => `[${block}]`).join(', ')}${blocks.length === 1 ? ',' : ''})`;

function documentSection({
	input,
	document,
	index
}: {
	input: GuardianSheetInput;
	document: GuardianSheetDocument;
	index: number;
}) {
	const { labels } = input;
	const meta = [
		`${labels.version} ${document.number} · ${shortHash(document.hash)}`,
		`${labels.signedAt} ${document.signedAt}`
	]
		.map(escapeText)
		.join(' · ');
	const { blocks } = document;
	// every document on its own pages: a signed page holds one document's lines
	const start = index > 0 ? '#pagebreak()\n' : '';
	// version and date beside the title where they fit, else on the line below
	return `${start}#heading(level: 2)[${escapeText(document.title)} #h(1fr) #box(text(size: 8.5pt, weight: "regular", fill: dmun-muted)[${meta}])]

${blocks.slice(0, -2).join('\n\n')}

#keep-with-signature(${contentArray(blocks.slice(-2))}, ${signatureBlock({ input, document, index })})`;
}

/** The documents the signed ones refer to, after them on pages of their own (read only). */
function referencesSection(input: GuardianSheetInput) {
	if (input.references.length === 0) return '';
	return `#pagebreak()
${typstReferences({ references: input.references, labels: input.labels })}`;
}

export function guardianSheetToTypst(input: GuardianSheetInput) {
	const { labels } = input;
	const facts = [
		{ label: labels.child, value: input.child.name },
		{ label: labels.birthday, value: input.child.birthday },
		{ label: labels.address, value: input.child.address }
	];
	return `${typstPreamble({ brand: input.brand, lang: input.lang })}
// read closely, mostly on screen: open lines and paragraphs; only the signature pages are printed
#set text(size: 10.5pt)
#set par(leading: 0.62em)
#show par: set block(spacing: 1.15em)
#show heading: it => block(above: 16pt, below: 7pt)[#text(size: 11.5pt, weight: "bold", it.body)]
#show heading.where(level: 1): it => block(above: 12pt, below: 10pt)[#text(size: 20pt, weight: "bold", fill: dmun-blue, it.body)]
// each document's title: the accent stripe, then bold, so where a document starts stands out
#show heading.where(level: 2): it => block(above: 20pt, below: 12pt, inset: (bottom: 4pt))[#dmun-stripe(length: 1.27cm)
  #v(-3pt)
  #text(size: 17pt, weight: "bold", fill: dmun-blue, it.body)]
${KEEP_WITH_SIGNATURE}
${FIT_TO_LINE}
#set page(
  paper: "a4",
  margin: (x: ${mm(SHEET_MARGIN.x)}, top: ${mm(SHEET_MARGIN.top)}, bottom: ${mm(SHEET_MARGIN.bottom)}),
  // the pages with signature lines are signed and sent; the others say not to print them
  header: locate(loc => {
    let signed = query(${SIGNATURE_LABEL}, loc).any(found => found.location().page() == loc.page())
    if signed {
      align(right, text(size: 8.5pt, fill: dmun-muted)[${escapeText(labels.signPage)} · ${escapeText(input.child.name)}])
    } else {
      block(width: 100%, fill: rgb("#F5A524"), inset: (x: 10pt, y: 5pt), radius: 3pt)[#text(size: 8.5pt, weight: "bold", fill: black)[${escapeText(labels.readOnly)}]]
    }
  })
)

${typstLetterhead({ logo: input.logo, lines: [`#strong[${escapeText(input.conference)}]`], gap: 8 })}
#heading(level: 1)[${escapeText(labels.title)}]

${escapeText(labels.intro)}

${typstFactBox(facts)}

${input.documents.map((document, index) => documentSection({ input, document, index })).join('\n\n')}

${referencesSection(input)}
`;
}
