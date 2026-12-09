import { afterEach, describe, expect, it, vi } from 'vitest';
import { Editor } from '@tiptap/core';
import Document from '@tiptap/extension-document';
import Paragraph from '@tiptap/extension-paragraph';
import Text from '@tiptap/extension-text';
import { createSelectionAnchor } from './selectionAnchor';

const editors: Editor[] = [];

function mountedEditor({ attached = true }: { attached?: boolean } = {}) {
	const element = document.createElement('div');
	if (attached) document.body.append(element);
	const editor = new Editor({
		element,
		extensions: [Document, Paragraph, Text],
		content: '<p>Some text to quote</p>'
	});
	editor.commands.setTextSelection({ from: 1, to: 5 });
	editors.push(editor);
	return editor;
}

const coords = (left: number, top: number) => ({ left, right: left, top, bottom: top + 10 });

const indexSizeError = () => {
	throw new DOMException(
		'Index or size is negative or greater than the allowed amount',
		'IndexSizeError'
	);
};

afterEach(() => {
	for (const editor of editors.splice(0)) editor.destroy();
	document.body.replaceChildren();
});

describe('createSelectionAnchor', () => {
	it("points at the selection's rectangle", () => {
		const editor = mountedEditor();
		vi.spyOn(editor.view, 'coordsAtPos').mockImplementation((pos) => coords(pos * 10, 20));
		const rect = createSelectionAnchor(editor)()?.getBoundingClientRect();
		expect(rect).toMatchObject({ left: 10, right: 50, top: 20, bottom: 30, width: 40 });
	});

	// #753: the DOM lagged behind the document and ProseMirror's measuring threw in TipTap's timer.
	it('keeps the last rectangle when measuring the selection throws', () => {
		const editor = mountedEditor();
		const coordsAtPos = vi
			.spyOn(editor.view, 'coordsAtPos')
			.mockImplementation((pos) => coords(pos * 10, 20));
		const anchor = createSelectionAnchor(editor);
		anchor();
		coordsAtPos.mockImplementation(indexSizeError);

		let rect:
			ReturnType<NonNullable<ReturnType<typeof anchor>>['getBoundingClientRect']> | undefined;
		expect(() => (rect = anchor()?.getBoundingClientRect())).not.toThrow();
		expect(rect).toMatchObject({ left: 10, right: 50, top: 20 });
	});

	it('points at the editor when the selection was never measured', () => {
		const editor = mountedEditor();
		vi.spyOn(editor.view, 'coordsAtPos').mockImplementation(indexSizeError);
		const editorRect = editor.view.dom.getBoundingClientRect();
		vi.spyOn(editor.view.dom, 'getBoundingClientRect').mockReturnValue(editorRect);
		expect(createSelectionAnchor(editor)()?.getBoundingClientRect()).toBe(editorRect);
	});

	it('gives nothing while the editor is not in the page or destroyed', () => {
		const detached = mountedEditor({ attached: false });
		vi.spyOn(detached.view, 'coordsAtPos').mockImplementation(indexSizeError);
		expect(createSelectionAnchor(detached)()).toBeNull();

		const destroyed = mountedEditor();
		const anchor = createSelectionAnchor(destroyed);
		destroyed.destroy();
		expect(anchor()).toBeNull();
	});
});
