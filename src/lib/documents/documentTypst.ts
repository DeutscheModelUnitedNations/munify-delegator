import { m } from '#lib/paraglide/messages';
import type { GuideNode } from '#lib/guide/document';
import { applyMarks } from '#lib/guide/guideTypst';
import {
	escapeTypstString as escapeString,
	escapeTypstText as escapeText,
	typstFactBox,
	typstFooter,
	typstLetterhead,
	typstPreamble,
	typstRunningHeader,
	type TypstBrand,
	type TypstLogo
} from '#lib/helpers/typstTemplate';
import { evaluate, type AnswerValue, type Answers, type DocumentFacts } from './conditions';
import {
	fieldAttrsSchema,
	infoAttrsSchema,
	type DocumentContent,
	type DocumentField
} from './schema';
import type { DocumentPlaceholderValues } from './fingerprint';
import { shortHash } from './fingerprint';

/**
 * A signed document as Typst source (`docs/plans/digital-documents.md`, "Signing"): the version's
 * text as the person saw it (the fields that showed for them, placeholders filled, their
 * answers), then a page proving the signature: who, when, from where, which version with its hash
 * and the versions of the documents it links. The labels come translated from the caller.
 */

export type SignedDocumentLabels = {
	/** "Nachweis der Unterschrift" */
	auditTitle: string;
	signedBy: string;
	signedAt: string;
	via: string;
	ip: string;
	userAgent: string;
	document: string;
	version: string;
	hash: string;
	references: string;
	minor: string;
	yes: string;
	no: string;
	signature: string;
	notAnswered: string;
};

export type SignedDocumentInput = {
	title: string;
	conference: string;
	content: DocumentContent;
	version: { number: number; hash: string };
	facts: DocumentFacts;
	answers: Answers;
	placeholders: DocumentPlaceholderValues;
	signer: {
		name: string;
		/** Already formatted in the conference's time zone. */
		signedAt: string;
		via: string;
		ip: string | null;
		userAgent: string | null;
		/** Path of the drawn signature next to the source. */
		signatureImage?: string;
	};
	/** The reference documents' versions the version names. */
	references: readonly { title: string; number: number; hash: string }[];
	labels: SignedDocumentLabels;
	brand: TypstBrand;
	/** The conference's logo next to the source (`typstBrandingOf`). */
	logo?: TypstLogo;
	lang: string;
};

type Context = Pick<SignedDocumentInput, 'facts' | 'answers' | 'placeholders'> & {
	labels: Pick<SignedDocumentLabels, 'notAnswered'>;
	/**
	 * For a guardian sheet: everything shows as for the signer, without saying that the sheet
	 * confirms the fields guardians approve.
	 */
	guardianSheet?: boolean;
	/** Added to every heading's level (the sheet puts documents under its own title). */
	headingShift?: number;
};

function inline({ nodes, context }: { nodes: readonly GuideNode[] | undefined; context: Context }) {
	return (nodes ?? [])
		.map((node): string => {
			if (node.type === 'hardBreak') return '#linebreak();';
			if (node.type === 'text')
				return applyMarks({ content: escapeText(node.text ?? ''), marks: node.marks });
			if (node.type === 'placeholder') {
				const name = node.attrs?.name;
				const entry = Object.entries(context.placeholders).find(([key]) => key === name);
				return `#strong[${escapeText(entry?.[1] ?? '')}];`;
			}
			if (node.type === 'documentLink') {
				const label = node.attrs?.label;
				return `#emph[${escapeText(typeof label === 'string' ? label : '')}];`;
			}
			if (node.type === 'documentInlineField') {
				const parsed = fieldAttrsSchema.safeParse(node.attrs);
				if (!parsed.success || !shows({ condition: parsed.data.condition, context })) return '';
				return inlineAnswer({ value: context.answers[parsed.data.fieldId], context });
			}
			return inline({ nodes: node.content, context });
		})
		.join('');
}

/** A ticked or empty box, drawn: the fonts need no ballot glyphs. */
/** A ticked or empty box, as a `grid` argument: code, so without `#`. */
const checkbox = (checked: boolean) =>
	`box(width: 9pt, height: 9pt, stroke: 0.8pt + black, baseline: 1pt)[${checked ? '#align(center + horizon)[#text(size: 8pt, weight: "bold")[X]]' : ''}]`;

/** Runs this long without a space get places to break: an answer never runs off the page. */
const LONGEST_RUN = 24;

/**
 * `text` with a zero-width space after every twelfth character of a run longer than
 * `LONGEST_RUN` without whitespace, where Typst may then break it.
 */
export function breakableRuns(text: string) {
	return text.replace(new RegExp(`\\S{${LONGEST_RUN + 1},}`, 'gu'), (run) =>
		[...run].map((char, index) => (index % 12 === 11 ? `${char}\u200B` : char)).join('')
	);
}

function answerText({
	value,
	labels
}: {
	value: AnswerValue | undefined;
	labels: Context['labels'];
}) {
	if (value === undefined || value === '') return `#emph[${escapeText(labels.notAnswered)}]`;
	if (typeof value === 'number') return escapeText(String(value));
	if (typeof value === 'string') {
		const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
		return escapeText(date ? `${date[3]}.${date[2]}.${date[1]}` : breakableRuns(value));
	}
	return escapeText(String(value));
}

/** An answer inside a sentence, underlined; a blank line to write on when there is none. */
function inlineAnswer({ value, context }: { value: AnswerValue | undefined; context: Context }) {
	if (value === undefined || value === '') return '#box(width: 3cm, stroke: (bottom: 0.6pt))[]';
	return `#underline[${answerText({ value, labels: context.labels })}]`;
}

/** A field as answered; for a minor, a field their guardians approve says so below (not on their sheet). */
function field({ field: shown, context }: { field: DocumentField; context: Context }) {
	const answered = answeredField({ field: shown, context });
	if (!shown.guardianConsent || !context.facts.minor || context.guardianSheet) return answered;
	return `${answered}\n#text(size: 0.85em, style: "italic", fill: dmun-muted)[${escapeText(m.documentGuardianConsentOnSheet())}]`;
}

function answeredField({ field, context }: { field: DocumentField; context: Context }) {
	const value = context.answers[field.fieldId];
	const label = escapeText(field.label);
	switch (field.fieldType) {
		case 'checkbox':
			return `#block(breakable: false, above: 12pt, below: 12pt)[#grid(columns: (auto, 1fr), column-gutter: 9pt, ${checkbox(value === true)}, [${label}])]`;
		case 'choice': {
			const chosen = Array.isArray(value) ? value : typeof value === 'string' ? [value] : [];
			const options = field.options
				.map(
					(option) => `${checkbox(chosen.includes(option.optionId))}, [${escapeText(option.label)}]`
				)
				.join(', ');
			return `#block(breakable: false, above: 14pt, below: 14pt)[#strong[${label}]\n#v(4pt)\n#pad(left: 4pt)[#grid(columns: (auto, 1fr), column-gutter: 9pt, row-gutter: 8pt, ${options})]]`;
		}
		default:
			return `#block(breakable: false, fill: dmun-tint, width: 100%, radius: 2pt, inset: (x: 12pt, y: 9pt), above: 14pt, below: 14pt)[#block(below: 5pt)[#text(size: 0.85em, fill: dmun-muted)[${label}]]${answerText({ value, labels: context.labels })}]`;
	}
}

const shows = ({
	condition,
	context
}: {
	condition: DocumentField['condition'];
	context: Context;
}) => evaluate({ condition, facts: context.facts, answers: context.answers });

function listItems({ node, context }: { node: GuideNode; context: Context }) {
	return (node.content ?? [])
		.map((item) => `[${blocks({ nodes: item.content, context })}]`)
		.join(', ');
}

function block({ node, context }: { node: GuideNode; context: Context }): string {
	switch (node.type) {
		case 'paragraph':
			return inline({ nodes: node.content, context });
		case 'heading': {
			const level = typeof node.attrs?.level === 'number' ? node.attrs.level : 2;
			return `#heading(level: ${Math.max(1, level - 1) + (context.headingShift ?? 0)})[${inline({ nodes: node.content, context })}]`;
		}
		case 'bulletList':
			return `#list(${listItems({ node, context })})`;
		case 'orderedList':
			return `#enum(${listItems({ node, context })})`;
		case 'blockquote':
			return `#quote(block: true)[${blocks({ nodes: node.content, context })}]`;
		case 'horizontalRule':
			return '#line(length: 100%, stroke: 0.75pt + black)';
		case 'documentField': {
			const parsed = fieldAttrsSchema.safeParse(node.attrs);
			if (!parsed.success || !shows({ condition: parsed.data.condition, context })) return '';
			return field({ field: parsed.data, context });
		}
		case 'documentInfo': {
			// shown like the text around it while its condition holds, with the fields inside
			const parsed = infoAttrsSchema.safeParse(node.attrs);
			if (!parsed.success || !shows({ condition: parsed.data.condition, context })) return '';
			return blocks({ nodes: node.content, context });
		}
		default:
			return blocks({ nodes: node.content, context });
	}
}

/** Each node as Typst markup, leaving out what shows nothing. */
function blockList({
	nodes,
	context
}: {
	nodes: readonly GuideNode[] | undefined;
	context: Context;
}): string[] {
	return (nodes ?? []).map((node) => block({ node, context })).filter((text) => text.length > 0);
}

function blocks({
	nodes,
	context
}: {
	nodes: readonly GuideNode[] | undefined;
	context: Context;
}): string {
	return blockList({ nodes, context }).join('\n\n');
}

/**
 * A document's text as its signer saw and answered it, for their guardians' sheet: placeholders
 * filled, what showed for them, every field with its answer. One entry per top-level block, so the
 * last ones can be kept on the page of the guardians' signatures.
 */
export function guardianDocumentBlocks({
	content,
	...context
}: Omit<Context, 'guardianSheet'> & { content: DocumentContent }) {
	return blockList({ nodes: content.content, context: { ...context, guardianSheet: true } });
}

/** `guardianDocumentBlocks` as one piece of markup, for a document only read (no signature). */
export function guardianDocumentBody(input: Parameters<typeof guardianDocumentBlocks>[0]) {
	return guardianDocumentBlocks(input).join('\n\n');
}

function auditPage(input: SignedDocumentInput) {
	const { labels, signer } = input;
	const facts = [
		{ label: labels.signedBy, value: signer.name },
		{ label: labels.signedAt, value: signer.signedAt },
		{ label: labels.via, value: signer.via },
		{ label: labels.minor, value: input.facts.minor ? labels.yes : labels.no },
		{ label: labels.document, value: input.title },
		{ label: labels.version, value: String(input.version.number) },
		...(signer.ip ? [{ label: labels.ip, value: signer.ip }] : []),
		...(signer.userAgent ? [{ label: labels.userAgent, value: signer.userAgent }] : []),
		// unbroken, so it gets the whole width
		{ label: labels.hash, value: input.version.hash, wide: true }
	];
	const references = input.references
		.map(
			(reference) =>
				`[${escapeText(reference.title)}], [${escapeText(String(reference.number))}], [#raw("${escapeString(shortHash(reference.hash))}")]`
		)
		.join(', ');
	const signature = signer.signatureImage
		? `#block[#strong[${escapeText(labels.signature)}]\n#v(4pt)\n#image("${escapeString(signer.signatureImage)}", height: 2.2cm)]`
		: '';
	return `#pagebreak()
#heading(level: 1)[${escapeText(labels.auditTitle)}]

${typstFactBox(facts)}

${signature}

${references ? `#heading(level: 3)[${escapeText(labels.references)}]\n\n#table(columns: (1fr, auto, auto), stroke: 0.5pt + dmun-muted, inset: 6pt, ${references})` : ''}`;
}

export function signedDocumentToTypst(input: SignedDocumentInput) {
	const footer = [
		input.conference,
		input.title,
		`${input.labels.version} ${input.version.number} · ${shortHash(input.version.hash)}`
	]
		.map(escapeText)
		.join(' · ');
	const letterhead = typstLetterhead({
		logo: input.logo,
		lines: [
			`#strong[${escapeText(input.conference)}]`,
			escapeText(`${input.labels.version} ${input.version.number}`)
		]
	});
	return `${typstPreamble({ brand: input.brand, lang: input.lang })}
// a contract is read closely: open lines and paragraphs
#set par(leading: 0.62em)
#show par: set block(spacing: 1.15em)
#set page(paper: "a4", margin: (x: 25mm, top: 22mm, bottom: 30mm),
  header: ${typstRunningHeader({ left: escapeText(input.title), right: escapeText(input.conference) })},
  footer: ${typstFooter({ left: footer, pageNumber: false })})

${letterhead}
#v(16pt)
#heading(level: 1)[${escapeText(input.title)}]

${blocks({ nodes: input.content.content, context: { ...input, headingShift: 1 } })}

${auditPage(input)}
`;
}
