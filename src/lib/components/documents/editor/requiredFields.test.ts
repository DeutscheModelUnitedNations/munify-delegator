import { describe, expect, it } from 'vitest';
import { getSchema } from '@tiptap/core';
import { EditorState, NodeSelection, TextSelection } from '@tiptap/pm/state';
import { documentExtensions } from './documentExtensions';
import { dropsRequiredField, fieldIdsOf, keepRequiredFields } from './requiredFields';

const schema = getSchema(
	documentExtensions({
		placeholder: '',
		requiredLabel: '',
		conditionalLabel: '',
		guardianLabel: 'Guardians',
		removeLabel: '',
		requiredLockedLabel: '',
		infoTitle: ''
	})
);

const field = (fieldId: string, required: boolean) => ({
	type: 'documentField',
	attrs: { fieldId, fieldType: 'checkbox', label: fieldId, required }
});
const paragraph = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] });

const doc = (...content: object[]) => schema.nodeFromJSON({ type: 'doc', content });

/** An editor state with the guard, fields `must` (required) and `may` between paragraphs. */
const stateWith = () =>
	EditorState.create({
		doc: doc(paragraph('Vorher'), field('must', true), field('may', false), paragraph('Nachher')),
		plugins: [keepRequiredFields()]
	});

describe('required fields', () => {
	it('lists the required ones', () => {
		expect([...fieldIdsOf({ doc: stateWith().doc, requiredOnly: true })]).toEqual(['must']);
	});

	it('finds a required field gone, not an optional one or a moved one', () => {
		const before = doc(field('must', true), field('may', false));
		expect(dropsRequiredField({ before, after: doc(field('may', false)) })).toBe(true);
		expect(dropsRequiredField({ before, after: doc(field('must', true)) })).toBe(false);
		expect(
			dropsRequiredField({ before, after: doc(field('may', false), field('must', true)) })
		).toBe(false);
		// made optional first, then it may go
		expect(dropsRequiredField({ before: doc(field('must', false)), after: doc() })).toBe(false);
	});

	it('lets a required field be made optional and required again', () => {
		const state = stateWith();
		const optional = state.apply(
			state.tr.setNodeMarkup(state.doc.child(0).nodeSize, undefined, {
				...state.doc.child(1).attrs,
				required: false
			})
		);
		expect([...fieldIdsOf({ doc: optional.doc, requiredOnly: true })]).toEqual([]);
		const again = optional.apply(
			optional.tr.setNodeMarkup(optional.doc.child(0).nodeSize, undefined, {
				...optional.doc.child(1).attrs,
				required: true
			})
		);
		expect([...fieldIdsOf({ doc: again.doc, requiredOnly: true })]).toEqual(['must']);
	});

	it('refuses removing a required field from the editor, however it is selected', () => {
		const state = stateWith();
		const required = state.apply(
			state.tr.setSelection(NodeSelection.create(state.doc, 8)).deleteSelection()
		);
		expect([...fieldIdsOf({ doc: required.doc, requiredOnly: true })]).toEqual(['must']);

		const across = state.apply(
			state.tr
				.setSelection(TextSelection.create(state.doc, 2, state.doc.content.size - 2))
				.deleteSelection()
		);
		expect(across.doc.eq(state.doc)).toBe(true);
	});

	it('lets an optional field go', () => {
		const state = stateWith();
		const mustSize = state.doc.child(1).nodeSize;
		const optionalAt = 8 + mustSize;
		const next = state.apply(
			state.tr.setSelection(NodeSelection.create(state.doc, optionalAt)).deleteSelection()
		);
		expect(next.doc.childCount).toBe(3);
	});
});
