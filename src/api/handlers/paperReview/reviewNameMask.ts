import { z } from 'zod';

/**
 * Masks the names a reviewer greets or signs with inside a review's text, so that review texts can
 * reach an AI assistant (`maskedComments`, `docs/mcp.md`). Best effort over free text, tuned to
 * mask too much rather than too little:
 *
 * - every part of a name is matched on its own (given, middle, family name, hyphenated parts),
 *   ignoring case, accents and umlaut spellings (Müller = Mueller = Muller), possessives too
 *   (Annas, Anna's);
 * - capitalised words within a small edit distance count as typos (1 from 5 letters, 2 from 8);
 * - initials: `A.` next to a name, and `AM` / `A.M.` / `AMM` spelling a person's initials;
 * - middle names the profile does not know: a capitalised word between two masked words, right
 *   before a masked family name, or right after a masked given name at the end of a line;
 * - a pseudonym (the name a review was published under) as a whole and by its distinctive words.
 *
 * Fails closed: without any name to look for, or for a document that is not a TipTap document,
 * there is no masked text (`undefined`); the caller then shows none.
 */

export const MASK = '[redacted]';

/** A person whose name is masked. */
export interface MaskedPerson {
	givenName: string | null | undefined;
	familyName: string | null | undefined;
	preferredUsername?: string | null | undefined;
}

/** A TipTap node, as a review's `comments` hold them. */
export interface ReviewNode {
	type: string;
	attrs?: Record<string, unknown>;
	content?: ReviewNode[];
	marks?: { type: string; attrs?: Record<string, unknown> }[];
	text?: string;
}

export interface ReviewDocument extends ReviewNode {
	type: 'doc';
}

type PartKind = 'given' | 'family' | 'other';

interface NamePart {
	forms: string[];
	kind: PartKind;
}

/** What `maskNames` looks for, built once per review. */
export interface NameMatcher {
	parts: NamePart[];
	initials: Set<string>;
	initialLetters: Set<string>;
	phrases: string[];
}

/**
 * Words that greet, sign or address people: never masked as a middle name or as a pseudonym's
 * word, though they stand next to names.
 */
const NOT_A_NAME = new Set(
	[
		'herr',
		'frau',
		'hallo',
		'hello',
		'hi',
		'hey',
		'liebe',
		'lieber',
		'liebes',
		'liebste',
		'liebsten',
		'grüße',
		'grüßen',
		'gruß',
		'viele',
		'beste',
		'besten',
		'herzliche',
		'herzlichen',
		'schöne',
		'dein',
		'deine',
		'euer',
		'eure',
		'ihr',
		'ihre',
		'your',
		'yours',
		'dear',
		'best',
		'regards',
		'kind',
		'mr',
		'mrs',
		'ms',
		'dr',
		'prof',
		'team',
		'das',
		'der',
		'die',
		'the',
		'und',
		'and',
		'von',
		'vom',
		'van',
		'de',
		'mit',
		'for',
		'für',
		'im',
		'in',
		'of',
		'delegation',
		'delegierte',
		'delegierter',
		'vorsitz',
		'sekretariat',
		'konferenz',
		'konferenzleitung',
		'forschungsdienst',
		'wissenschaftlicher',
		'dienst',
		'secretariat',
		'research',
		'service'
	].map(foldCase)
);

/** A word's first letter as a whole code point, also beyond the Basic Multilingual Plane. */
function firstLetter(word: string) {
	return [...word][0] ?? '';
}

function foldCase(text: string) {
	return text.toLocaleLowerCase('de');
}

const UMLAUTS: Record<string, string> = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' };

function stripMarks(text: string) {
	return text.normalize('NFD').replace(/\p{M}/gu, '');
}

/** The spellings a word is compared in: accents dropped, and umlauts written out. */
function formsOf(word: string) {
	const lower = foldCase(word.normalize('NFC'));
	const written = stripMarks(lower.replace(/[äöüß]/g, (letter) => UMLAUTS[letter]));
	const dropped = stripMarks(lower).replace(/ß/g, 'ss');
	return written === dropped ? [written] : [written, dropped];
}

/** The words of a name: split at spaces, hyphens and dots, without single letters. */
function wordsOfName(name: string) {
	return name
		.split(/[\s\-\u2010.,]+/u)
		.map((word) => word.replace(/[^\p{L}\p{M}'’]/gu, ''))
		.filter((word) => [...word].length >= 2);
}

/** The edit distance a word may have to a name part of this length. */
function toleranceFor(length: number) {
	if (length >= 8) return 2;
	if (length >= 5) return 1;
	return 0;
}

/** Levenshtein distance, giving up (`limit + 1`) once it exceeds `limit`. */
function editDistance({ a, b, limit }: { a: string; b: string; limit: number }) {
	if (Math.abs(a.length - b.length) > limit) return limit + 1;
	let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
	for (let i = 1; i <= a.length; i++) {
		const current = [i];
		let rowMinimum = i;
		for (let j = 1; j <= b.length; j++) {
			const cost = a[i - 1] === b[j - 1] ? 0 : 1;
			const value = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost);
			current.push(value);
			rowMinimum = Math.min(rowMinimum, value);
		}
		if (rowMinimum > limit) return limit + 1;
		previous = current;
	}
	return previous[b.length];
}

function addPart({ parts, word, kind }: { parts: NamePart[]; word: string; kind: PartKind }) {
	parts.push({ forms: formsOf(word), kind });
}

/** The initials a person's name can be written as: all parts, and first plus last. */
function initialsOf(words: string[]) {
	const letters = words.map((word) => stripMarks(firstLetter(word)).toUpperCase());
	const all = letters.join('');
	const firstLast = letters.length >= 2 ? `${letters[0]}${letters[letters.length - 1]}` : '';
	return [all, firstLast].filter((initials) => initials.length >= 2);
}

/**
 * What to look for in a review: the people's names (the reviewer) and the pseudonyms (the name the
 * review was published under). Undefined when there is nothing to look for.
 */
export function createNameMatcher({
	people,
	pseudonyms
}: {
	people: readonly MaskedPerson[];
	pseudonyms: readonly (string | null | undefined)[];
}): NameMatcher | undefined {
	const matcher: NameMatcher = {
		parts: [],
		initials: new Set(),
		initialLetters: new Set(),
		phrases: []
	};
	for (const person of people) addPerson({ matcher, person });
	for (const pseudonym of pseudonyms) addPseudonym({ matcher, pseudonym });
	return matcher.parts.length === 0 && matcher.phrases.length === 0 ? undefined : matcher;
}

function addPerson({ matcher, person }: { matcher: NameMatcher; person: MaskedPerson }) {
	const given = wordsOfName(person.givenName ?? '');
	const family = wordsOfName(person.familyName ?? '');
	const preferred = wordsOfName(person.preferredUsername ?? '');
	for (const word of given) addPart({ parts: matcher.parts, word, kind: 'given' });
	for (const word of family) addPart({ parts: matcher.parts, word, kind: 'family' });
	for (const word of preferred) addPart({ parts: matcher.parts, word, kind: 'other' });
	for (const value of initialsOf([...given, ...family])) matcher.initials.add(value);
	for (const word of [...given, ...family]) {
		matcher.initialLetters.add(stripMarks(firstLetter(word)).toUpperCase());
	}
}

/** A pseudonym is masked as a whole, and by its words that are no greeting or team word. */
function addPseudonym({
	matcher,
	pseudonym
}: {
	matcher: NameMatcher;
	pseudonym: string | null | undefined;
}) {
	const phrase = pseudonym?.trim();
	if (!phrase) return;
	matcher.phrases.push(phrase);
	for (const word of wordsOfName(phrase)) {
		if (!NOT_A_NAME.has(foldCase(word))) addPart({ parts: matcher.parts, word, kind: 'other' });
	}
}

interface Word {
	start: number;
	end: number;
	text: string;
}

const WORD = /[\p{L}\p{M}]+(?:['’\-\u2010][\p{L}\p{M}]+)*['’]?/gu;

function wordsIn(text: string): Word[] {
	return [...text.matchAll(WORD)].map((match) => ({
		start: match.index,
		end: match.index + match[0].length,
		text: match[0]
	}));
}

function isCapitalised(word: string) {
	const first = firstLetter(word);
	return first !== first.toLocaleLowerCase('de') && first === first.toLocaleUpperCase('de');
}

/** A word and what it reads as without a possessive ending (Annas, Anna's, Thomas'). */
function readings(word: string) {
	const bare = word.replace(/['’]$/u, '');
	const variants = new Set([bare]);
	const apostrophe = /^(.*\p{L})['’]s$/u.exec(bare);
	if (apostrophe) variants.add(apostrophe[1]);
	if (/\p{L}s$/u.test(bare) && [...bare].length >= 4) variants.add(bare.slice(0, -1));
	return [...variants];
}

/** Whether one spelling of a word is one of a name part's, or a typo of it (capitalised only). */
function matchesPart({ part, forms, fuzzy }: { part: NamePart; forms: string[]; fuzzy: boolean }) {
	return part.forms.some((form) => {
		if (forms.includes(form)) return true;
		const limit = fuzzy ? toleranceFor(form.length) : 0;
		return limit > 0 && forms.some((value) => editDistance({ a: value, b: form, limit }) <= limit);
	});
}

/** The name part a word matches, if any. */
function matchedPart({ matcher, word }: { matcher: NameMatcher; word: string }) {
	const candidates = [word, ...word.split(/[-\u2010]/u)].flatMap(readings);
	const fuzzy = isCapitalised(word);
	for (const candidate of candidates) {
		const forms = formsOf(candidate);
		const part = matcher.parts.find((value) => matchesPart({ part: value, forms, fuzzy }));
		if (part) return part;
	}
	return undefined;
}

/** Whether only spaces (no line break, no punctuation) stand between two words. */
function adjacent({ text, left, right }: { text: string; left: Word; right: Word }) {
	return /^[ \t\u00a0]+$/u.test(text.slice(left.end, right.start));
}

/** Whether a line ends after this word (only punctuation and spaces before it). */
function endsLine({ text, word }: { text: string; word: Word }) {
	return /^[ \t\u00a0,.;:!?)]*(?:\n|$)/u.test(text.slice(word.end));
}

type WordKind = PartKind | 'middle' | 'initial' | undefined;

interface Reading {
	matcher: NameMatcher;
	text: string;
	words: Word[];
	kinds: WordKind[];
}

/** Whether only spaces stand between the word at `index` and its neighbour at `index + step`. */
function neighbourKind({
	reading,
	index,
	step
}: {
	reading: Reading;
	index: number;
	step: 1 | -1;
}) {
	const neighbour = reading.words[index + step];
	if (!neighbour) return undefined;
	const [left, right] =
		step === 1 ? [reading.words[index], neighbour] : [neighbour, reading.words[index]];
	return adjacent({ text: reading.text, left, right }) ? reading.kinds[index + step] : undefined;
}

/** `A.` right before a name (`A. Müller`) or right after one (`Anna M.`). */
function isInitialNextToName({ reading, index }: { reading: Reading; index: number }) {
	const { text, words, kinds, matcher } = reading;
	const word = words[index];
	if (!/^\p{Lu}$/u.test(word.text) || text[word.end] !== '.') return false;
	if (!matcher.initialLetters.has(stripMarks(word.text))) return false;
	const after = words[index + 1];
	const nextIsName =
		!!after && !!kinds[index + 1] && /^\.[ \t\u00a0]*$/u.test(text.slice(word.end, after.start));
	return nextIsName || !!neighbourKind({ reading, index, step: -1 });
}

/**
 * A capitalised word the profile does not know, standing where a middle name would: between two
 * names, right before a family name, or after a given name at the end of a line.
 */
function isMiddleName({ reading, index }: { reading: Reading; index: number }) {
	const word = reading.words[index];
	if (!isCapitalised(word.text) || [...word.text].length < 2) return false;
	const before = neighbourKind({ reading, index, step: -1 });
	const after = neighbourKind({ reading, index, step: 1 });
	if (before && after) return true;
	if (after === 'family') return true;
	return (before === 'given' || before === 'middle') && namesToLineEnd({ reading, index });
}

/** How many unknown names may follow a given name at the end of a line (Anna Lena Maria). */
const MAX_TRAILING_NAMES = 3;

/**
 * Whether the words from `index` to the end of its line are a short run of capitalised words, as a
 * signature's middle names are: no greeting or team word among them, only spaces between them.
 */
function namesToLineEnd({ reading, index }: { reading: Reading; index: number }) {
	const { words, text } = reading;
	for (let offset = 0; offset < MAX_TRAILING_NAMES; offset++) {
		const word = words[index + offset];
		if (!word || !isCapitalised(word.text) || NOT_A_NAME.has(foldCase(word.text))) return false;
		if (endsLine({ text, word })) return true;
		const next = words[index + offset + 1];
		if (!next || !adjacent({ text, left: word, right: next })) return false;
	}
	return false;
}

/** What a word not matched itself turns out to be next to the names around it. */
function inferredKind({ reading, index }: { reading: Reading; index: number }): WordKind {
	if (NOT_A_NAME.has(foldCase(reading.words[index].text))) return undefined;
	if (isInitialNextToName({ reading, index })) return 'initial';
	return isMiddleName({ reading, index }) ? 'middle' : undefined;
}

/** Initials spelling a name as a word (`AM`). */
function isInitialsWord({ matcher, word }: { matcher: NameMatcher; word: Word }) {
	return /^\p{Lu}{2,4}$/u.test(word.text) && matcher.initials.has(stripMarks(word.text));
}

/** What each word of the text is: a name part, a middle name, an initial, or nothing. */
function kindsOfWords({ matcher, text }: { matcher: NameMatcher; text: string }): Reading {
	const words = wordsIn(text);
	const kinds: WordKind[] = words.map(
		(word) =>
			matchedPart({ matcher, word: word.text })?.kind ??
			(isInitialsWord({ matcher, word }) ? 'initial' : undefined)
	);
	const reading = { matcher, text, words, kinds };
	// a middle name found makes the next one a neighbour of a name: until nothing changes
	let changed = true;
	while (changed) {
		changed = false;
		for (let index = 0; index < words.length; index++) {
			if (kinds[index]) continue;
			kinds[index] = inferredKind({ reading, index });
			changed ||= !!kinds[index];
		}
	}
	return reading;
}

/** Initials written with dots (`A.M.`). */
function dottedInitialRanges({ matcher, text }: { matcher: NameMatcher; text: string }) {
	return [...text.matchAll(/(?<![\p{L}.])(?:\p{Lu}\.\s?){2,4}/gu)]
		.filter((match) => matcher.initials.has(stripMarks(match[0].replace(/[.\s]/g, ''))))
		.map((match): [number, number] => [match.index, match.index + match[0].trimEnd().length]);
}

/** A pseudonym as a whole, any case, any spaces between its words. */
function phraseRanges({ matcher, text }: { matcher: NameMatcher; text: string }) {
	return matcher.phrases.flatMap((phrase) => {
		const pattern = new RegExp(
			phrase
				.split(/\s+/u)
				.map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
				.join('\\s+'),
			'giu'
		);
		return [...text.matchAll(pattern)].map((match): [number, number] => [
			match.index,
			match.index + match[0].length
		]);
	});
}

/** Ranges of `text` to mask, sorted and merged. */
function rangesToMask({ matcher, text }: { matcher: NameMatcher; text: string }) {
	const { words, kinds } = kindsOfWords({ matcher, text });
	const wordRanges = words.flatMap((word, index): [number, number][] => {
		if (!kinds[index]) return [];
		const end = kinds[index] === 'initial' && text[word.end] === '.' ? word.end + 1 : word.end;
		return [[word.start, end]];
	});
	return mergeRanges([
		...wordRanges,
		...dottedInitialRanges({ matcher, text }),
		...phraseRanges({ matcher, text })
	]);
}

function mergeRanges(ranges: [number, number][]) {
	const sorted = [...ranges].sort((a, b) => a[0] - b[0]);
	const merged: [number, number][] = [];
	for (const [start, end] of sorted) {
		const last = merged[merged.length - 1];
		// names standing next to each other ("Anna Lena Müller") become one mask
		if (last && start <= last[1] + 1) {
			last[1] = Math.max(last[1], end);
		} else {
			merged.push([start, end]);
		}
	}
	return merged;
}

/** A text with the names `matcher` finds replaced by `[redacted]`. */
export function maskNames({ matcher, text }: { matcher: NameMatcher; text: string }) {
	return applyRanges({ text, ranges: rangesToMask({ matcher, text }), offset: 0 });
}

/** The part of `text` (starting at `offset` of the whole) with the ranges masked. */
function applyRanges({
	text,
	ranges,
	offset
}: {
	text: string;
	ranges: readonly [number, number][];
	offset: number;
}) {
	let result = '';
	for (let index = 0; index < text.length; index++) {
		const position = offset + index;
		const range = ranges.find(([start, end]) => position >= start && position < end);
		if (!range) result += text[index];
		else if (position === range[0]) result += MASK;
	}
	return result;
}

// --- Documents ----------------------------------------------------------------------------------

const MAX_DEPTH = 40;

const markSchema = z.object({
	type: z.string(),
	attrs: z.record(z.string(), z.unknown()).optional()
});

const nodeSchema: z.ZodType<ReviewNode> = z.lazy(() =>
	z.object({
		type: z.string(),
		attrs: z.record(z.string(), z.unknown()).optional(),
		content: z.array(nodeSchema).optional(),
		marks: z.array(markSchema).optional(),
		text: z.string().optional()
	})
);

function depthOf(node: ReviewNode): number {
	return 1 + Math.max(0, ...(node.content ?? []).map(depthOf));
}

const documentSchema = z
	.object({ type: z.literal('doc'), content: z.array(nodeSchema).optional() })
	.refine((document) => depthOf(document) <= MAX_DEPTH);

/** A stored review text as a document, or undefined when it is none. */
export function parseReviewDocument(value: unknown): ReviewDocument | undefined {
	const parsed = documentSchema.safeParse(value);
	return parsed.success ? parsed.data : undefined;
}

/** What an inline node stands for in its block's text: its text, a line break, or one object. */
function inlineText(node: ReviewNode) {
	if (node.type === 'text') return node.text ?? '';
	if (node.type === 'hardBreak') return '\n';
	return '\ufffc';
}

/** Masks the inline children of a block together, so a name split by formatting is still found. */
/**
 * Attributes with the names in their text values masked: a link's target (`mailto:` an address
 * with the reviewer's name), an image's alt text, anything a stored document carries.
 */
function maskAttrs({
	matcher,
	attrs
}: {
	matcher: NameMatcher;
	attrs: Record<string, unknown> | undefined;
}) {
	if (!attrs) return undefined;
	return Object.fromEntries(
		Object.entries(attrs).map(([key, value]) => [
			key,
			typeof value === 'string' ? maskNames({ matcher, text: value }) : value
		])
	);
}

/** A node's own attributes and its marks' attributes masked; its text and content left alone. */
function maskNodeAttrs({ matcher, node }: { matcher: NameMatcher; node: ReviewNode }) {
	const masked: ReviewNode = { ...node };
	if (node.attrs) masked.attrs = maskAttrs({ matcher, attrs: node.attrs });
	if (node.marks) {
		masked.marks = node.marks.map((mark) =>
			mark.attrs ? { ...mark, attrs: maskAttrs({ matcher, attrs: mark.attrs }) } : mark
		);
	}
	return masked;
}

/**
 * Masks the inline children of a block together, so a name split by formatting is still found.
 * A child with content of its own (a block beside text, which the editor does not write) is masked
 * on its own.
 */
function maskInline({ matcher, nodes }: { matcher: NameMatcher; nodes: ReviewNode[] }) {
	const ranges = rangesToMask({ matcher, text: nodes.map(inlineText).join('') });
	const masked: ReviewNode[] = [];
	let offset = 0;
	for (const node of nodes) {
		const length = inlineText(node).length;
		if (node.type === 'text') {
			const value = applyRanges({ text: node.text ?? '', ranges, offset });
			// TipTap refuses empty text nodes: a name continued from the node before leaves nothing
			if (value) masked.push({ ...maskNodeAttrs({ matcher, node }), text: value });
		} else {
			masked.push(maskNode({ matcher, node }));
		}
		offset += length;
	}
	return masked;
}

function maskNode({ matcher, node }: { matcher: NameMatcher; node: ReviewNode }): ReviewNode {
	const withAttrs = maskNodeAttrs({ matcher, node });
	if (node.text !== undefined) {
		// a text node outside a block (not written by the editor): masked on its own
		withAttrs.text = maskNames({ matcher, text: node.text });
	}
	if (!node.content) return withAttrs;
	const inline = node.content.some((child) => child.type === 'text');
	const content = inline
		? maskInline({ matcher, nodes: node.content })
		: node.content.map((child) => maskNode({ matcher, node: child }));
	return { ...withAttrs, content };
}

/**
 * A review's text with the names masked, or undefined when that cannot be done with confidence:
 * the text is no document, or there is no name to look for.
 */
export function maskReviewDocument({
	value,
	matcher
}: {
	value: unknown;
	matcher: NameMatcher | undefined;
}): ReviewDocument | undefined {
	const document = parseReviewDocument(value);
	if (!document || !matcher) return undefined;
	return { ...maskNode({ matcher, node: document }), type: 'doc' };
}
