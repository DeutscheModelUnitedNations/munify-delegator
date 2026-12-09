/**
 * "Find in paper": finds a review's quote in the paper, highlights it for a moment and scrolls to
 * it. A plain paper is a TipTap editor and is highlighted by decorations (`CiteHighlight`), whether
 * it is read-only or being edited; other paper content (the resolution editor) by wrapping the
 * matches in the DOM.
 */
import type { Editor, TiptapEditorHTMLElement } from '@tiptap/core';
import {
	findCiteRanges,
	setCiteHighlights
} from '#lib/components/paper/editor/extensions/CiteHighlight';

export interface FindCiteResult {
	found: boolean;
	matchCount: number;
}

/** How long a found quote stays highlighted (the length of `cite-highlight-pulse`). */
const HIGHLIGHT_MS = 2000;

const NOT_FOUND: FindCiteResult = { found: false, matchCount: 0 };

/**
 * Finds all occurrences of the quoted text in the paper container,
 * highlights them, and scrolls to the first match
 */
export function findAndHighlightCite({
	searchText,
	paperContainer
}: {
	searchText: string;
	paperContainer: HTMLElement | null;
}): FindCiteResult {
	// Normalize search text (collapse whitespace)
	const normalizedSearch = searchText.replace(/\s+/g, ' ').trim();
	if (!paperContainer || !normalizedSearch) return NOT_FOUND;

	const editor = paperEditorIn(paperContainer);
	if (editor) return highlightInEditor({ editor, searchText: normalizedSearch });
	return highlightInDom({ paperContainer, searchText: normalizedSearch });
}

/** The TipTap editor showing the paper, if the paper is one (TipTap keeps it on its root). */
function paperEditorIn(container: HTMLElement): Editor | undefined {
	const root = container.querySelector<TiptapEditorHTMLElement>('.ProseMirror');
	const editor = root?.editor;
	return editor && !editor.isDestroyed ? editor : undefined;
}

/** The pending end of each editor's highlight, so a new search is not cut short by an old one. */
const highlightTimers = new WeakMap<Editor, ReturnType<typeof setTimeout>>();

function highlightInEditor({
	editor,
	searchText
}: {
	editor: Editor;
	searchText: string;
}): FindCiteResult {
	clearTimeout(highlightTimers.get(editor));
	const ranges = findCiteRanges({ doc: editor.state.doc, searchText });
	setCiteHighlights({ view: editor.view, ranges });
	if (ranges.length === 0) return NOT_FOUND;

	editor.view.dom.querySelector('.cite-highlight')?.scrollIntoView({
		behavior: 'smooth',
		block: 'center'
	});
	highlightTimers.set(
		editor,
		setTimeout(() => {
			if (!editor.isDestroyed) setCiteHighlights({ view: editor.view, ranges: [] });
		}, HIGHLIGHT_MS)
	);
	return { found: true, matchCount: ranges.length };
}

function highlightInDom({
	paperContainer,
	searchText
}: {
	paperContainer: HTMLElement;
	searchText: string;
}): FindCiteResult {
	// Clean up any existing highlights first
	clearCiteHighlights(paperContainer);

	// Find all matches and wrap them in highlight spans
	const highlightSpans = findAndWrapMatches({ container: paperContainer, searchText });
	if (highlightSpans.length === 0) return NOT_FOUND;

	// Scroll to the first match
	highlightSpans[0].scrollIntoView({
		behavior: 'smooth',
		block: 'center'
	});

	// Schedule cleanup after animation
	setTimeout(() => {
		clearCiteHighlights(paperContainer);
	}, HIGHLIGHT_MS);

	return { found: true, matchCount: highlightSpans.length };
}

/**
 * Removes all cite highlight spans from the container
 */
function clearCiteHighlights(container: HTMLElement): void {
	const highlights = container.querySelectorAll('.cite-highlight');
	for (const span of highlights) {
		const parent = span.parentNode;
		if (parent) {
			// Move children out of the span
			while (span.firstChild) {
				parent.insertBefore(span.firstChild, span);
			}
			parent.removeChild(span);
			parent.normalize();
		}
	}
}

/**
 * Finds all occurrences of searchText in the container and wraps them in highlight spans
 */
function findAndWrapMatches({
	container,
	searchText
}: {
	container: HTMLElement;
	searchText: string;
}): HTMLElement[] {
	const highlightSpans: HTMLElement[] = [];

	// Get all text-containing elements
	const blockSelectors = [
		'p',
		'li',
		'h1',
		'h2',
		'h3',
		'h4',
		'div[data-type="preamble-clause"]',
		'div[data-type="operative-clause"]',
		'div[data-type="sub-clause"]'
	];

	const blocks = container.querySelectorAll(blockSelectors.join(', '));

	for (const block of blocks) {
		const blockText = block.textContent || '';
		const normalizedBlockText = blockText.replace(/\s+/g, ' ');

		// Check if this block contains the search text
		if (!normalizedBlockText.includes(searchText)) {
			continue;
		}

		// Find and highlight the text within this block
		const spans = highlightTextInBlock({ block: block as HTMLElement, searchText });
		highlightSpans.push(...spans);
	}

	return highlightSpans;
}

type TextNodeSpan = { node: Text; start: number; end: number };

/**
 * The block's text nodes, each with where its whitespace-normalized text starts and ends in the
 * block's combined normalized text, and that combined text.
 */
function mapTextNodes(block: HTMLElement): { combinedText: string; nodeMap: TextNodeSpan[] } {
	let combinedText = '';
	const nodeMap: TextNodeSpan[] = [];
	const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, null);
	let node: Node | null;
	while ((node = walker.nextNode())) {
		if (!(node instanceof Text)) continue;
		const normalizedNodeText = (node.textContent || '').replace(/\s+/g, ' ');
		nodeMap.push({
			node,
			start: combinedText.length,
			end: combinedText.length + normalizedNodeText.length
		});
		combinedText += normalizedNodeText;
	}
	return { combinedText, nodeMap };
}

/**
 * Wraps the part of `node` that the normalized range [matchStart, matchEnd) of the combined text
 * covers in a highlight span. Returns the span, or undefined if the node holds none of the match
 * or the range cannot be wrapped.
 */
function highlightInNode({
	span: { node, start, end },
	matchStart,
	matchEnd
}: {
	span: TextNodeSpan;
	matchStart: number;
	matchEnd: number;
}): HTMLElement | undefined {
	// Check if this node overlaps with our match
	if (end <= matchStart || start >= matchEnd) return undefined;

	// Calculate overlap within this node
	const overlapStart = Math.max(0, matchStart - start);
	const overlapEnd = Math.min(end - start, matchEnd - start);

	// Map normalized positions back to original text positions
	const positions = mapNormalizedToOriginal({
		originalText: node.textContent || '',
		normalizedStart: overlapStart,
		normalizedEnd: overlapEnd
	});
	if (positions.start >= positions.end) return undefined;

	try {
		const range = document.createRange();
		range.setStart(node, positions.start);
		range.setEnd(node, positions.end);

		const span = document.createElement('span');
		span.className = 'cite-highlight';
		range.surroundContents(span);
		return span;
	} catch {
		// surroundContents can fail if range spans element boundaries
		return undefined;
	}
}

/**
 * Highlights all occurrences of searchText within a single block element
 */
function highlightTextInBlock({
	block,
	searchText
}: {
	block: HTMLElement;
	searchText: string;
}): HTMLElement[] {
	const highlightSpans: HTMLElement[] = [];
	const { combinedText, nodeMap } = mapTextNodes(block);

	// Find all occurrences of search text
	let searchIndex = 0;
	while ((searchIndex = combinedText.indexOf(searchText, searchIndex)) !== -1) {
		const searchEnd = searchIndex + searchText.length;

		// Find which text nodes this match spans
		for (const entry of nodeMap) {
			const span = highlightInNode({ span: entry, matchStart: searchIndex, matchEnd: searchEnd });
			if (span) highlightSpans.push(span);
		}

		searchIndex = searchEnd;
	}

	return highlightSpans;
}

/**
 * Maps positions in normalized text (whitespace collapsed) back to original text
 */
function mapNormalizedToOriginal({
	originalText,
	normalizedStart,
	normalizedEnd
}: {
	originalText: string;
	normalizedStart: number;
	normalizedEnd: number;
}): { start: number; end: number } {
	let originalPos = 0;
	let normalizedPos = 0;
	let resultStart = 0;
	let resultEnd = originalText.length;

	while (originalPos < originalText.length && normalizedPos <= normalizedEnd) {
		if (normalizedPos === normalizedStart) {
			resultStart = originalPos;
		}

		const char = originalText[originalPos];
		if (/\s/.test(char)) {
			// Skip consecutive whitespace (counts as 1 in normalized)
			while (originalPos < originalText.length - 1 && /\s/.test(originalText[originalPos + 1])) {
				originalPos++;
			}
		}

		originalPos++;
		normalizedPos++;

		if (normalizedPos === normalizedEnd) {
			resultEnd = originalPos;
			break;
		}
	}

	return { start: resultStart, end: resultEnd };
}
