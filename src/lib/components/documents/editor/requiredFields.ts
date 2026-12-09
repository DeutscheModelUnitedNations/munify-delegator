import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { isFieldNode } from '#lib/documents/schema';

/** The ids of the fields in an editor document, only those marked required with `requiredOnly`. */
export function fieldIdsOf({
	doc,
	requiredOnly = false
}: {
	doc: ProseMirrorNode;
	requiredOnly?: boolean;
}) {
	const ids = new Set<string>();
	doc.descendants((node) => {
		if (isFieldNode(node.type.name) && (!requiredOnly || node.attrs.required === true)) {
			const id: unknown = node.attrs.fieldId;
			if (typeof id === 'string') ids.add(id);
		}
		return node.isBlock;
	});
	return ids;
}

/**
 * Whether a change takes a required field out of the text. Moving one keeps its id, and making it
 * optional keeps the field: neither counts.
 */
export function dropsRequiredField({
	before,
	after
}: {
	before: ProseMirrorNode;
	after: ProseMirrorNode;
}) {
	const kept = fieldIdsOf({ doc: after });
	return [...fieldIdsOf({ doc: before, requiredOnly: true })].some((id) => !kept.has(id));
}

/**
 * Refuses every change removing a required field, however it comes (bin, Backspace, a selection
 * typed over, cut): it has to be made optional first.
 */
export const keepRequiredFields = () =>
	new Plugin({
		key: new PluginKey('keepRequiredFields'),
		filterTransaction: (tr, state) =>
			!tr.docChanged || !dropsRequiredField({ before: state.doc, after: tr.doc })
	});
