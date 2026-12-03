import type { PapertypeEnum } from '#lib/api/rumbleClient/client';
import { extractTextFromTipTapJson } from '#lib/components/paper/editor/diffViewer/diffUtils';
import {
	getFirstTextContent,
	getSubClauseLabel,
	isClauseEmpty,
	migrateResolution,
	type ClauseBlock,
	type Resolution,
	type SubClause,
	type ResolutionHeaderData
} from '#lib/components/paper/editor/resolution/index';

/** One indentation step of a subclause in copied text. */
const INDENT = '    ';

/** Drops a single trailing `,` `;` `.` or `:`; the copy sets the punctuation the PDF sets. */
function stripTrailingPunct(text: string) {
	return text.trim().replace(/[,;.:]\s*$/, '');
}

/**
 * The lines of a clause's blocks after its first text: continuation text and nested subclauses.
 * `isLast` says whether the clause ends the resolution, which ends its last line with a full stop.
 */
function blockLines({
	blocks,
	depth,
	isLast
}: {
	blocks: ClauseBlock[];
	depth: number;
	isLast: boolean;
}): string[] {
	return blocks.slice(1).flatMap((block, index) => {
		const isLastBlock = index === blocks.length - 2;
		if (block.type === 'subclauses') {
			return subclauseLines({ items: block.items, depth, isLast: isLastBlock && isLast });
		}
		if (!block.content.trim()) return [];
		const punct = isLastBlock && isLast ? '.' : ';';
		return [`${INDENT.repeat(depth)}${stripTrailingPunct(block.content)}${punct}`];
	});
}

/** Labelled subclauses at `depth` (1 = "(a)"), each followed by its own nested blocks. */
function subclauseLines({
	items,
	depth,
	isLast
}: {
	items: SubClause[];
	depth: number;
	isLast: boolean;
}): string[] {
	const nonEmpty = items.filter((item) => !isClauseEmpty(item));
	return nonEmpty.flatMap((item, index) => {
		const isLastItem = index === nonEmpty.length - 1 && isLast;
		const punct = item.blocks.length === 1 && isLastItem ? '.' : ';';
		const label = getSubClauseLabel(index, depth);
		const first = `${INDENT.repeat(depth)}${label} ${stripTrailingPunct(getFirstTextContent(item))}${punct}`;
		return [first, ...blockLines({ blocks: item.blocks, depth: depth + 1, isLast: isLastItem })];
	});
}

/**
 * A resolution as plain text, laid out and punctuated like its PDF: topic, the committee's
 * headline, preamble clauses ending in commas, numbered operative clauses with labelled,
 * indented subclauses, the last one ending in a full stop.
 */
export function resolutionPlainText({
	resolution,
	header = {}
}: {
	resolution: Resolution;
	header?: ResolutionHeaderData;
}) {
	const headline =
		header.committeeResolutionHeadline ??
		(header.committeeFullName
			? `The ${header.committeeFullName}`
			: `The ${resolution.committeeName}`);

	const preamble = resolution.preamble
		.filter((clause) => clause.content.trim())
		.map((clause) => `${stripTrailingPunct(clause.content)},`);

	const operative = resolution.operative.filter((clause) => !isClauseEmpty(clause));
	const operativeClauses = operative.map((clause, index) => {
		const isLast = index === operative.length - 1;
		const punct = clause.blocks.length === 1 && isLast ? '.' : ';';
		const first = `${index + 1}. ${stripTrailingPunct(getFirstTextContent(clause))}${punct}`;
		return [first, ...blockLines({ blocks: clause.blocks, depth: 1, isLast })].join('\n');
	});

	return [header.topic, `${headline},`, ...preamble, ...operativeClauses]
		.filter((part) => part !== undefined && part !== '')
		.join('\n\n');
}

/**
 * The text a paper's copy button puts on the clipboard: working papers as a resolution (empty
 * when their content is no valid resolution), every other paper as its paragraphs and lists.
 */
export function paperCopyText({
	type,
	content,
	header
}: {
	type: PapertypeEnum;
	content: unknown;
	header?: ResolutionHeaderData;
}) {
	if (!content) return '';
	if (type !== 'WORKING_PAPER') return extractTextFromTipTapJson(content);
	// Content that is no resolution (the page offers it as a download) has no text to copy;
	// `migrateResolution` throws for it
	try {
		return resolutionPlainText({ resolution: migrateResolution(content), header });
	} catch {
		return '';
	}
}
