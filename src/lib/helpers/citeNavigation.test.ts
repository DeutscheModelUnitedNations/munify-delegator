import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { Editor } from '@tiptap/core';
import Document from '@tiptap/extension-document';
import Paragraph from '@tiptap/extension-paragraph';
import Text from '@tiptap/extension-text';
import Bold from '@tiptap/extension-bold';
import { CiteHighlight } from '#lib/components/paper/editor/extensions/CiteHighlight';
import { findAndHighlightCite } from './citeNavigation';

function container(html: string) {
	const element = document.createElement('div');
	element.innerHTML = html;
	return element;
}

const highlights = (element: HTMLElement) =>
	[...element.querySelectorAll('.cite-highlight')].map((span) => span.textContent);

describe('findAndHighlightCite', () => {
	const scrollIntoView = vi.fn();

	beforeEach(() => {
		vi.useFakeTimers();
		Element.prototype.scrollIntoView = scrollIntoView;
	});

	afterEach(() => {
		vi.useRealTimers();
		scrollIntoView.mockReset();
	});

	test('finds nothing without a container or a search text', () => {
		expect(findAndHighlightCite({ searchText: 'text', paperContainer: null })).toEqual({
			found: false,
			matchCount: 0
		});
		expect(
			findAndHighlightCite({ searchText: '  \n ', paperContainer: container('<p>text</p>') })
		).toEqual({
			found: false,
			matchCount: 0
		});
	});

	test('finds nothing when no block contains the text', () => {
		const element = container('<p>Ganz anderer Inhalt</p><span>gesucht</span>');
		expect(findAndHighlightCite({ searchText: 'gesucht', paperContainer: element })).toEqual({
			found: false,
			matchCount: 0
		});
		expect(scrollIntoView).not.toHaveBeenCalled();
	});

	test('highlights every match, scrolls to the first and clears them again later', () => {
		const element = container(
			'<p>Die Resolution fordert,</p><li>Nichts</li><h2>Sie fordert</h2><li>und fordert erneut.</li>'
		);
		expect(findAndHighlightCite({ searchText: 'fordert', paperContainer: element })).toEqual({
			found: true,
			matchCount: 3
		});
		expect(highlights(element)).toEqual(['fordert', 'fordert', 'fordert']);
		expect(scrollIntoView).toHaveBeenCalledOnce();
		expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'center' });

		vi.advanceTimersByTime(2000);
		expect(highlights(element)).toEqual([]);
		expect(element.querySelector('p')?.textContent).toBe('Die Resolution fordert,');
		expect(element.querySelector('p')?.childNodes).toHaveLength(1);
	});

	test('clears the highlights of an earlier search first', () => {
		const element = container('<p>alpha beta</p>');
		findAndHighlightCite({ searchText: 'alpha', paperContainer: element });
		expect(findAndHighlightCite({ searchText: 'beta', paperContainer: element })).toEqual({
			found: true,
			matchCount: 1
		});
		expect(highlights(element)).toEqual(['beta']);
	});

	test('matches across collapsed whitespace and keeps the original spacing', () => {
		const element = container('<p>Die   Generalversammlung\n  beschließt</p>');
		expect(
			findAndHighlightCite({
				searchText: 'Generalversammlung   beschließt',
				paperContainer: element
			})
		).toEqual({
			found: true,
			matchCount: 1
		});
		expect(highlights(element)).toEqual(['Generalversammlung\n  beschließt']);
	});

	test('highlights the matching part of each text node a match spans', () => {
		const element = container('<p>erst <b>fett</b> dann</p>');
		expect(findAndHighlightCite({ searchText: 'st fett da', paperContainer: element })).toEqual({
			found: true,
			matchCount: 3
		});
		expect(highlights(element)).toEqual(['st ', 'fett', ' da']);
	});

	test('finds clauses of the resolution editor', () => {
		const element = container(
			'<div data-type="operative-clause">ersucht den Generalsekretär</div><div>ersucht nicht</div>'
		);
		expect(
			findAndHighlightCite({ searchText: 'ersucht', paperContainer: element }).matchCount
		).toBe(1);
	});

	test('skips a match it cannot wrap', () => {
		const element = container('<p>Text</p>');
		const surround = vi.spyOn(Range.prototype, 'surroundContents').mockImplementation(() => {
			throw new Error('partially selected node');
		});
		expect(findAndHighlightCite({ searchText: 'Text', paperContainer: element })).toEqual({
			found: false,
			matchCount: 0
		});
		surround.mockRestore();
	});
});

describe('findAndHighlightCite in a paper editor', () => {
	const scrollIntoView = vi.fn();
	const editors: Editor[] = [];

	/** A paper as `PaperFormat` shows it: a TipTap editor with `CiteHighlight` in a container. */
	function paperEditor(content: string, { editable }: { editable: boolean }) {
		const paperContainer = document.createElement('div');
		document.body.appendChild(paperContainer);
		const editor = new Editor({
			element: paperContainer,
			editable,
			content,
			extensions: [Document, Paragraph, Text, Bold, CiteHighlight]
		});
		editors.push(editor);
		return { editor, paperContainer };
	}

	beforeEach(() => {
		vi.useFakeTimers();
		Element.prototype.scrollIntoView = scrollIntoView;
	});

	afterEach(() => {
		vi.useRealTimers();
		scrollIntoView.mockReset();
		for (const editor of editors.splice(0)) editor.destroy();
		document.body.innerHTML = '';
	});

	// The author's view is editable: ProseMirror read the spans wrapped into its DOM back and
	// redrew the paragraph without them, so the author never saw a highlight.
	test.each([true, false])(
		'keeps the highlight in an editor that is editable: %s',
		async (editable) => {
			const { editor, paperContainer } = paperEditor(
				'<p>Die Delegation <strong>fordert</strong> mehr Schulen.</p>',
				{ editable }
			);
			const before = editor.getJSON();

			expect(findAndHighlightCite({ searchText: 'fordert mehr', paperContainer })).toEqual({
				found: true,
				matchCount: 1
			});
			// ProseMirror reads DOM changes back from its MutationObserver, a microtask later
			await Promise.resolve();
			await vi.advanceTimersByTimeAsync(0);

			expect(highlights(paperContainer).join('')).toBe('fordert mehr');
			expect(scrollIntoView).toHaveBeenCalledOnce();
			expect(editor.getJSON()).toEqual(before);
		}
	);

	test('clears the highlight after two seconds, a new search keeping its own', async () => {
		const { paperContainer } = paperEditor('<p>alpha beta</p>', { editable: true });
		findAndHighlightCite({ searchText: 'alpha', paperContainer });
		vi.advanceTimersByTime(1500);
		findAndHighlightCite({ searchText: 'beta', paperContainer });
		vi.advanceTimersByTime(1000);
		expect(highlights(paperContainer)).toEqual(['beta']);
		vi.advanceTimersByTime(1000);
		expect(highlights(paperContainer)).toEqual([]);
	});

	test('a quote the paper does not hold clears the earlier highlight', () => {
		const { paperContainer } = paperEditor('<p>alpha beta</p>', { editable: true });
		findAndHighlightCite({ searchText: 'alpha', paperContainer });
		expect(findAndHighlightCite({ searchText: 'gamma', paperContainer })).toEqual({
			found: false,
			matchCount: 0
		});
		expect(highlights(paperContainer)).toEqual([]);
	});
});
