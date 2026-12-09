import { Extension } from '@tiptap/core';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view';

/** A stretch of the document a quote was found at, as ProseMirror positions. */
export type CiteRange = { from: number; to: number };

/**
 * The blocks a quote is looked for in, one at a time: as "Find in paper" always did, and as
 * `quoteCheck.ts` (an assistant's review draft) mirrors it.
 */
const SEARCHED_BLOCKS = new Set(['paragraph', 'heading', 'listItem']);

/**
 * A block's text run together as the browser's `textContent` would (marks and hard breaks add
 * nothing), whitespace runs collapsed to one space, with the document position of each character.
 */
function blockText(block: ProseMirrorNode, blockPos: number) {
	let text = '';
	const positions: number[] = [];
	block.descendants((child, offset) => {
		if (!child.isText || !child.text) return;
		const start = blockPos + 1 + offset;
		for (let i = 0; i < child.text.length; i++) {
			const char = /\s/.test(child.text[i]) ? ' ' : child.text[i];
			if (char === ' ' && text.endsWith(' ')) continue;
			text += char;
			positions.push(start + i);
		}
	});
	return { text, positions };
}

/**
 * Where `searchText` (whitespace collapsed) stands in the document: every occurrence inside one
 * searched block, in document order, each once (a list item and its paragraph find the same one).
 */
export function findCiteRanges({
	doc,
	searchText
}: {
	doc: ProseMirrorNode;
	searchText: string;
}): CiteRange[] {
	const needle = searchText.replace(/\s+/g, ' ').trim();
	if (!needle) return [];
	const found = new Map<string, CiteRange>();
	doc.descendants((node, pos) => {
		if (!SEARCHED_BLOCKS.has(node.type.name)) return;
		const { text, positions } = blockText(node, pos);
		let index = text.indexOf(needle);
		while (index !== -1) {
			const from = positions[index];
			const to = positions[index + needle.length - 1] + 1;
			found.set(`${from}-${to}`, { from, to });
			index = text.indexOf(needle, index + needle.length);
		}
	});
	return [...found.values()].sort((a, b) => a.from - b.from);
}

const citeHighlightKey = new PluginKey<DecorationSet>('citeHighlight');

function isCiteRanges(value: unknown): value is CiteRange[] {
	return (
		Array.isArray(value) &&
		value.every(
			(range) =>
				typeof range === 'object' &&
				range !== null &&
				typeof range.from === 'number' &&
				typeof range.to === 'number'
		)
	);
}

/**
 * Shows `ranges` highlighted (`.cite-highlight`), replacing what was highlighted before; an empty
 * list clears the highlight. The document is untouched: no change, no undo step, no update event.
 */
export function setCiteHighlights({ view, ranges }: { view: EditorView; ranges: CiteRange[] }) {
	view.dispatch(view.state.tr.setMeta(citeHighlightKey, ranges).setMeta('addToHistory', false));
}

/**
 * Highlights the passages a review quotes ("Find in paper") as decorations. Writing into the
 * editor's DOM would not do: an editable editor (the author's view, a reviewer's edit) reads such a
 * change back and redraws its text without it.
 */
export const CiteHighlight = Extension.create({
	name: 'citeHighlight',

	addProseMirrorPlugins() {
		return [
			new Plugin<DecorationSet>({
				key: citeHighlightKey,
				state: {
					init: () => DecorationSet.empty,
					apply(tr, highlights) {
						const ranges: unknown = tr.getMeta(citeHighlightKey);
						if (!isCiteRanges(ranges)) return highlights.map(tr.mapping, tr.doc);
						return DecorationSet.create(
							tr.doc,
							ranges.map(({ from, to }) => Decoration.inline(from, to, { class: 'cite-highlight' }))
						);
					}
				},
				props: {
					decorations: (state) => citeHighlightKey.getState(state)
				}
			})
		];
	}
});
