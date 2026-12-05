import { Node, mergeAttributes, type Extensions } from '@tiptap/core';
import Document from '@tiptap/extension-document';
import Paragraph from '@tiptap/extension-paragraph';
import Text from '@tiptap/extension-text';
import Bold from '@tiptap/extension-bold';
import Italic from '@tiptap/extension-italic';
import Underline from '@tiptap/extension-underline';
import HardBreak from '@tiptap/extension-hard-break';
import Heading from '@tiptap/extension-heading';
import Blockquote from '@tiptap/extension-blockquote';
import Link from '@tiptap/extension-link';
import { BulletList, ListItem, OrderedList } from '@tiptap/extension-list';
import { Dropcursor, Gapcursor, Placeholder, UndoRedo } from '@tiptap/extensions';
import type { FieldType } from '#lib/documents/schema';

/**
 * The TipTap set of the documents editor (`docs/plans/digital-documents.md`): text as in the guide
 * plus sections, fields, placeholders and links to reference documents, named as
 * `DOCUMENT_NODES` (`#lib/documents/schema`). Unset attributes are null here;
 * `fromEditorJson` leaves them out before the content is stored.
 */

export const FIELD_TYPE_ICONS: Record<FieldType, string> = {
	checkbox: 'check-square',
	choice: 'list-checks',
	text: 'text-aa',
	number: 'hash',
	date: 'calendar-blank'
};

const nullAttrs = (...names: string[]) =>
	Object.fromEntries(names.map((name) => [name, { default: null }]));

/** A badge on a field in the editor, when `shown`. */
const badgeIf = ({ shown, kind, text }: { shown: unknown; kind: string; text: string }) =>
	shown ? [['span', { class: `badge badge-sm badge-${kind}` }, text]] : [];

/** A part of a document the flow shows on its own, with an optional condition. */
const DocumentSection = Node.create<{ untitled: string; conditional: string }>({
	name: 'documentSection',
	group: 'block',
	content: 'block+',
	defining: true,
	isolating: true,
	addOptions: () => ({ untitled: '', conditional: '' }),
	addAttributes: () => ({ ...nullAttrs('sectionId', 'condition'), title: { default: '' } }),
	parseHTML: () => [{ tag: 'section[data-document-section]' }],
	renderHTML({ node, HTMLAttributes }) {
		return [
			'section',
			mergeAttributes(HTMLAttributes, {
				'data-document-section': '',
				class: 'document-section',
				'data-title': node.attrs.title || this.options.untitled,
				'data-conditional': node.attrs.condition ? this.options.conditional : null
			}),
			0
		];
	}
});

/** A field, shown as a chip; its settings are edited in the panel beside the editor. */
const DocumentField = Node.create<{ requiredLabel: string; conditional: string }>({
	name: 'documentField',
	group: 'block',
	atom: true,
	selectable: true,
	draggable: true,
	addOptions: () => ({ requiredLabel: '', conditional: '' }),
	addAttributes: () => ({
		...nullAttrs(
			'fieldId',
			'fieldType',
			'label',
			'help',
			'condition',
			'meaning',
			'consent',
			'multiple',
			'options',
			'multiline',
			'maxLength',
			'integer',
			'min',
			'max'
		),
		required: { default: false }
	}),
	parseHTML: () => [{ tag: 'div[data-document-field]' }],
	renderHTML({ node, HTMLAttributes }) {
		const type: FieldType = node.attrs.fieldType ?? 'checkbox';
		return [
			'div',
			mergeAttributes(HTMLAttributes, { 'data-document-field': '', class: 'document-field' }),
			['i', { class: `ph-duotone ph-${FIELD_TYPE_ICONS[type]}`, 'aria-hidden': 'true' }],
			['span', { class: 'document-field-label' }, node.attrs.label ?? ''],
			...badgeIf({ shown: node.attrs.required, kind: 'warning', text: this.options.requiredLabel }),
			...badgeIf({ shown: node.attrs.condition, kind: 'info', text: this.options.conditional })
		];
	}
});

/** A value filled in per person: `{{Name}}`. */
const DocumentPlaceholder = Node.create({
	name: 'placeholder',
	group: 'inline',
	inline: true,
	atom: true,
	addAttributes: () => ({ name: { default: 'Name' } }),
	parseHTML: () => [{ tag: 'span[data-document-placeholder]' }],
	renderHTML({ node, HTMLAttributes }) {
		return [
			'span',
			mergeAttributes(HTMLAttributes, { 'data-document-placeholder': '', class: 'document-chip' }),
			`{{${node.attrs.name}}}`
		];
	}
});

/** A link to a reference document of the same conference. */
const DocumentLink = Node.create({
	name: 'documentLink',
	group: 'inline',
	inline: true,
	atom: true,
	addAttributes: () => ({ documentId: { default: null }, label: { default: null } }),
	parseHTML: () => [{ tag: 'span[data-document-link]' }],
	renderHTML({ node, HTMLAttributes }) {
		return [
			'span',
			mergeAttributes(HTMLAttributes, {
				'data-document-link': '',
				class: 'document-chip document-chip-link'
			}),
			['i', { class: 'ph-duotone ph-file-text', 'aria-hidden': 'true' }],
			node.attrs.label ?? ''
		];
	}
});

export function documentExtensions({
	placeholder,
	untitledSection,
	conditional,
	requiredLabel
}: {
	placeholder: string;
	untitledSection: string;
	conditional: string;
	requiredLabel: string;
}): Extensions {
	return [
		Document,
		Paragraph,
		Text,
		Bold,
		Italic,
		Underline,
		HardBreak,
		Heading.configure({ levels: [2, 3, 4] }),
		Blockquote,
		BulletList,
		OrderedList,
		ListItem,
		Link.configure({
			openOnClick: false,
			autolink: true,
			protocols: ['mailto'],
			isAllowedUri: (url) => /^(https?:|mailto:)/i.test(url)
		}),
		DocumentSection.configure({ untitled: untitledSection, conditional }),
		DocumentField.configure({ requiredLabel, conditional }),
		DocumentPlaceholder,
		DocumentLink,
		Dropcursor,
		Gapcursor,
		UndoRedo,
		Placeholder.configure({ placeholder })
	];
}
