import { describe, expect, it } from 'vitest';
import { getSchema } from '@tiptap/core';
import { DOMParser, DOMSerializer } from '@tiptap/pm/model';
import { documentExtensions, fieldAttrsFrom, fieldView } from './documentExtensions';

const schema = getSchema(
	documentExtensions({
		placeholder: '',
		requiredLabel: 'Pflicht',
		conditionalLabel: 'Bedingt',
		guardianLabel: 'Guardians',
		removeLabel: 'Entfernen',
		requiredLockedLabel: 'Gesperrt',
		infoTitle: 'Bedingter Text'
	})
);

const attrs = {
	fieldId: '20000000-0000-4000-8000-000000000001',
	fieldType: 'choice',
	label: 'Wofür',
	required: true,
	multiple: true,
	options: [{ id: 'press', label: 'Presse' }],
	condition: { kind: 'minor', minor: true }
};

describe('document field in HTML', () => {
	it('comes back whole after rendering and parsing (copy, paste, re-reading the page)', () => {
		const doc = schema.nodeFromJSON({
			type: 'doc',
			content: [{ type: 'documentField', attrs }]
		});
		const html = DOMSerializer.fromSchema(schema).serializeFragment(doc.content);
		const wrapper = document.createElement('div');
		wrapper.append(html);
		expect(wrapper.innerHTML).not.toContain('[object Object]');

		const parsed = DOMParser.fromSchema(schema).parse(wrapper);
		expect(parsed.child(0).attrs).toMatchObject(attrs);
	});

	it('is no field when its JSON is broken', () => {
		const element = document.createElement('div');
		element.dataset.documentField = '{broken';
		expect(fieldAttrsFrom(element)).toBe(false);
		element.dataset.documentField = '[1]';
		expect(fieldAttrsFrom(element)).toBe(false);
	});
});

describe('fieldView', () => {
	const view = ({ locked }: { locked?: string }) =>
		fieldView({
			dom: document.createElement('div'),
			removeLabel: 'Entfernen',
			locked,
			remove: () => undefined
		});

	it('is a box the browser does not edit and ProseMirror does not re-read', () => {
		const { dom, ignoreMutation } = view({});
		expect(dom.contentEditable).toBe('false');
		expect(ignoreMutation()).toBe(true);
	});

	it('switches the bin off for a required field, saying why', () => {
		const button = view({ locked: 'Gesperrt' }).dom.querySelector('button');
		expect(button?.disabled).toBe(true);
		expect(button?.title).toBe('Gesperrt');
		expect(view({}).dom.querySelector('button')?.disabled).toBe(false);
	});
});
