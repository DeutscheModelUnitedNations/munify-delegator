import { afterEach, describe, expect, it } from 'vitest';
import { Editor } from '@tiptap/core';
import { NodeSelection } from '@tiptap/pm/state';
import { documentExtensions } from './documentExtensions';
import { removeInfo, setFieldAttrs, setFieldInline } from './fieldCommands';

const fieldId = '20000000-0000-4000-8000-000000000001';
const field = { fieldId, fieldType: 'checkbox' as const, label: 'Neues Feld', required: false };

let editor: Editor | undefined;
afterEach(() => {
	editor?.destroy();
	document.body.replaceChildren();
});

function setUp() {
	const element = document.createElement('div');
	const input = document.createElement('textarea');
	document.body.append(element, input);
	editor = new Editor({
		element,
		extensions: documentExtensions({
			placeholder: '',
			requiredLabel: '',
			conditionalLabel: '',
			guardianLabel: 'Guardians',
			removeLabel: '',
			requiredLockedLabel: '',
			infoTitle: ''
		}),
		content: {
			type: 'doc',
			content: [
				{ type: 'paragraph', content: [{ type: 'text', text: 'Text' }] },
				{ type: 'documentField', attrs: field }
			]
		}
	});
	const pos = editor.state.doc.child(0).nodeSize;
	editor.commands.setNodeSelection(pos);
	input.focus();
	return { editor, input, pos };
}

describe('setFieldAttrs', () => {
	it('writes the field and keeps it selected, the focus staying in the panel', () => {
		const { editor, input, pos } = setUp();
		setFieldAttrs({ editor, pos, field: { ...field, label: 'Neues FeldX' } });

		expect(document.activeElement).toBe(input);
		expect(editor.state.selection).toBeInstanceOf(NodeSelection);
		expect(editor.state.doc.child(1).attrs.label).toBe('Neues FeldX');
	});

	it('leaves the field in the text through many changes, as typing makes', () => {
		const { editor, pos } = setUp();
		for (const label of ['N', 'Na', 'Nam', 'Name'])
			setFieldAttrs({ editor, pos, field: { ...field, label } });
		setFieldAttrs({ editor, pos, field: { ...field, label: 'Name', help: 'Hilfe' } });

		expect(editor.state.doc.childCount).toBe(2);
		expect(editor.state.doc.child(1).attrs).toMatchObject({ label: 'Name', help: 'Hilfe' });
	});
});

describe('moving fields into sentences and taking info blocks out', () => {
	const textField = {
		fieldId,
		fieldType: 'text' as const,
		label: 'Wohnort',
		required: false,
		multiline: true,
		maxLength: 100
	};

	function setUpWith(content: object[]) {
		const element = document.createElement('div');
		document.body.append(element);
		const created = new Editor({
			element,
			extensions: documentExtensions({
				placeholder: '',
				requiredLabel: '',
				conditionalLabel: '',
				guardianLabel: 'Guardians',
				removeLabel: '',
				requiredLockedLabel: '',
				infoTitle: ''
			}),
			content: { type: 'doc', content }
		});
		editor = created;
		return created;
	}

	it('puts a field into a sentence of its own and back below it, still selected', () => {
		const active = setUpWith([
			{ type: 'paragraph', content: [{ type: 'text', text: 'Text' }] },
			{ type: 'documentField', attrs: textField }
		]);
		const pos = active.state.doc.child(0).nodeSize;
		setFieldInline({ editor: active, pos, field: textField, inline: true });
		const paragraph = active.state.doc.child(1);
		expect(paragraph.type.name).toBe('paragraph');
		expect(paragraph.child(0).type.name).toBe('documentInlineField');
		// a sentence holds one line only
		expect(paragraph.child(0).attrs.multiline).toBe(false);
		expect(active.state.selection).toBeInstanceOf(NodeSelection);

		setFieldInline({ editor: active, pos: pos + 1, field: textField, inline: false });
		const names: string[] = [];
		active.state.doc.forEach((node) => names.push(node.type.name));
		expect(names).toEqual(['paragraph', 'paragraph', 'documentField']);
		expect(active.state.selection).toBeInstanceOf(NodeSelection);
	});

	it('takes an info block out with or without its text', () => {
		const info = {
			type: 'documentInfo',
			attrs: { infoId: '60000000-0000-4000-8000-000000000001' },
			content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Nur manchmal' }] }]
		};
		const keep = setUpWith([info]);
		removeInfo({ editor: keep, pos: 0, keepText: true });
		expect(keep.state.doc.child(0).type.name).toBe('paragraph');
		expect(keep.state.doc.textContent).toBe('Nur manchmal');
		keep.destroy();

		const drop = setUpWith([info, { type: 'paragraph' }]);
		removeInfo({ editor: drop, pos: 0, keepText: false });
		expect(drop.state.doc.textContent).toBe('');
	});
});
