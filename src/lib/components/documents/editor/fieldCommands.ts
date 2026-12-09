import type { Editor } from '@tiptap/core';
import { NodeSelection } from '@tiptap/pm/state';
import type { DocumentField, DocumentInfo } from '#lib/documents/schema';

/**
 * Writes a field's settings from the panel beside the text and keeps it selected. Unlike the
 * toolbar, it leaves the focus where it is: in the panel's input, typing on. Focusing the text
 * would send the next key there, replacing the selected field.
 */
export function setFieldAttrs({
	editor,
	pos,
	field
}: {
	editor: Editor;
	pos: number;
	field: DocumentField;
}) {
	const tr = editor.state.tr.setNodeMarkup(pos, undefined, field);
	editor.view.dispatch(tr.setSelection(NodeSelection.create(tr.doc, pos)));
}

/**
 * Moves a field into a sentence or out onto a line of its own, keeping it selected: a block
 * becomes a paragraph holding it, a field in a sentence goes below that sentence's paragraph.
 */
export function setFieldInline({
	editor,
	pos,
	field,
	inline
}: {
	editor: Editor;
	pos: number;
	field: DocumentField;
	inline: boolean;
}) {
	const { state } = editor;
	const node = state.doc.nodeAt(pos);
	if (!node) return;
	const { documentField, documentInlineField, paragraph } = state.schema.nodes;
	const tr = state.tr;
	if (inline) {
		const attrs = field.fieldType === 'text' ? { ...field, multiline: false } : field;
		tr.replaceWith(
			pos,
			pos + node.nodeSize,
			paragraph.create(null, documentInlineField.create(attrs))
		);
		tr.setSelection(NodeSelection.create(tr.doc, pos + 1));
	} else {
		const $pos = state.doc.resolve(pos);
		const after = $pos.after($pos.depth);
		tr.delete(pos, pos + node.nodeSize);
		const at = tr.mapping.map(after);
		tr.insert(at, documentField.create(field));
		tr.setSelection(NodeSelection.create(tr.doc, at));
	}
	editor.view.dispatch(tr);
}

/** Writes an info block's condition; the cursor stays in its text. */
export function setInfoAttrs({
	editor,
	pos,
	info
}: {
	editor: Editor;
	pos: number;
	info: DocumentInfo;
}) {
	editor.view.dispatch(editor.state.tr.setNodeMarkup(pos, undefined, info));
}

/** Takes an info block out: `keepText` leaves its text in place, else the text goes with it. */
export function removeInfo({
	editor,
	pos,
	keepText
}: {
	editor: Editor;
	pos: number;
	keepText: boolean;
}) {
	const node = editor.state.doc.nodeAt(pos);
	if (!node) return;
	const tr = editor.state.tr;
	if (keepText) tr.replaceWith(pos, pos + node.nodeSize, node.content);
	else tr.delete(pos, pos + node.nodeSize);
	editor.view.dispatch(tr);
}
