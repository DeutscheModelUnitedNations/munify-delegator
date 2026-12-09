import { afterEach, describe, expect, test } from 'vitest';
import { Editor, type JSONContent } from '@tiptap/core';
import Document from '@tiptap/extension-document';
import Paragraph from '@tiptap/extension-paragraph';
import Text from '@tiptap/extension-text';
import Bold from '@tiptap/extension-bold';
import Heading from '@tiptap/extension-heading';
import { BulletList, ListItem } from '@tiptap/extension-list';
import { UndoRedo } from '@tiptap/extensions';
import { CiteHighlight, findCiteRanges, setCiteHighlights } from './CiteHighlight';

const editors: Editor[] = [];

function editorWith(content: string | JSONContent, { editable = true } = {}) {
	const element = document.createElement('div');
	document.body.appendChild(element);
	const editor = new Editor({
		element,
		editable,
		content,
		extensions: [
			Document,
			Paragraph,
			Text,
			Bold,
			Heading,
			BulletList,
			ListItem,
			UndoRedo,
			CiteHighlight
		]
	});
	editors.push(editor);
	return editor;
}

/** A paragraph of text runs, bold where asked (JSON keeps whitespace that HTML parsing drops). */
const paragraph = (...runs: [text: string, bold?: boolean][]): JSONContent => ({
	type: 'doc',
	content: [
		{
			type: 'paragraph',
			content: runs.map(([text, bold]) => ({
				type: 'text',
				text,
				...(bold ? { marks: [{ type: 'bold' }] } : {})
			}))
		}
	]
});

const textAt = (editor: Editor, { from, to }: { from: number; to: number }) =>
	editor.state.doc.textBetween(from, to);

const highlights = (editor: Editor) =>
	[...editor.view.dom.querySelectorAll('.cite-highlight')].map((span) => span.textContent);

afterEach(() => {
	for (const editor of editors.splice(0)) editor.destroy();
	document.body.innerHTML = '';
});

describe('findCiteRanges', () => {
	test('finds every occurrence, in document order', () => {
		const editor = editorWith('<p>Die Resolution fordert,</p><h2>Sie fordert</h2><p>Nichts</p>');
		const ranges = findCiteRanges({ doc: editor.state.doc, searchText: 'fordert' });
		expect(ranges.map((range) => textAt(editor, range))).toEqual(['fordert', 'fordert']);
		expect(ranges[0].from).toBeLessThan(ranges[1].from);
	});

	test('finds nothing for an empty quote or one the paper does not hold', () => {
		const editor = editorWith('<p>Ganz anderer Inhalt</p>');
		expect(findCiteRanges({ doc: editor.state.doc, searchText: ' \n ' })).toEqual([]);
		expect(findCiteRanges({ doc: editor.state.doc, searchText: 'gesucht' })).toEqual([]);
	});

	test('matches across marks and collapsed whitespace', () => {
		const editor = editorWith(paragraph(['erst '], ['fett', true], ['   dann']));
		const [range] = findCiteRanges({ doc: editor.state.doc, searchText: 'st  fett dann' });
		expect(textAt(editor, range)).toBe('st fett   dann');
	});

	test('collapses whitespace that meets at a mark boundary', () => {
		const editor = editorWith(paragraph(['Wir '], [' fordern', true]));
		const [range] = findCiteRanges({ doc: editor.state.doc, searchText: 'Wir fordern' });
		expect(textAt(editor, range)).toBe('Wir  fordern');
	});

	test('finds a list item’s text once, though item and paragraph both hold it', () => {
		const editor = editorWith('<ul><li><p>Schulen bauen</p></li></ul>');
		expect(findCiteRanges({ doc: editor.state.doc, searchText: 'Schulen' })).toHaveLength(1);
	});

	test('does not match across two paragraphs', () => {
		const editor = editorWith('<p>Ende eins</p><p>Anfang zwei</p>');
		expect(findCiteRanges({ doc: editor.state.doc, searchText: 'eins Anfang' })).toEqual([]);
	});
});

describe('setCiteHighlights', () => {
	test('highlights without changing the document, its history or telling about an update', () => {
		const editor = editorWith('<p>Die Delegation fordert mehr Schulen.</p>');
		const before = editor.getJSON();
		let updates = 0;
		editor.on('update', () => updates++);

		const ranges = findCiteRanges({ doc: editor.state.doc, searchText: 'mehr Schulen' });
		setCiteHighlights({ view: editor.view, ranges });

		expect(highlights(editor)).toEqual(['mehr Schulen']);
		expect(editor.getJSON()).toEqual(before);
		expect(updates).toBe(0);
		expect(editor.can().undo()).toBe(false);
	});

	test('replaces the earlier highlight and clears with an empty list', () => {
		const editor = editorWith('<p>alpha beta</p>');
		const find = (searchText: string) => findCiteRanges({ doc: editor.state.doc, searchText });
		setCiteHighlights({ view: editor.view, ranges: find('alpha') });
		setCiteHighlights({ view: editor.view, ranges: find('beta') });
		expect(highlights(editor)).toEqual(['beta']);
		setCiteHighlights({ view: editor.view, ranges: [] });
		expect(highlights(editor)).toEqual([]);
	});

	test('the highlight follows an edit made while it shows', () => {
		const editor = editorWith('<p>alpha beta</p>');
		setCiteHighlights({
			view: editor.view,
			ranges: findCiteRanges({ doc: editor.state.doc, searchText: 'beta' })
		});
		editor.commands.insertContentAt(1, 'neu ');
		expect(highlights(editor)).toEqual(['beta']);
	});
});
