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
import { DOMSerializer } from '@tiptap/pm/model';
import type { FieldType } from '#lib/documents/schema';
import { keepRequiredFields } from './requiredFields';

/**
 * The TipTap set of the documents editor (`docs/plans/digital-documents.md`): text as in the guide
 * plus fields (blocks or inside sentences), info blocks, placeholders and links to reference
 * documents, named as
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

/** A field's attributes, null unset, kept out of the HTML (see `fieldAttrsFrom`). */
const fieldAttrs = (...names: string[]) =>
	Object.fromEntries(names.map((name) => [name, { default: null, rendered: false }]));

/** A field's attributes back from its `data-document-field` JSON; a broken one is no field. */
export const fieldAttrsFrom = (element: HTMLElement) =>
	jsonAttrsFrom(element.dataset.documentField);

/** Attributes from the JSON a node keeps in one data attribute; a broken one is no node. */
function jsonAttrsFrom(json: string | undefined): Record<string, unknown> | false {
	try {
		const value: unknown = JSON.parse(json ?? '');
		return typeof value === 'object' && value !== null && !Array.isArray(value)
			? Object.fromEntries(Object.entries(value))
			: false;
	} catch {
		return false;
	}
}

/** A badge on a field in the editor, when `shown`. */
const badgeIf = ({ shown, kind, text }: { shown: unknown; kind: string; text: string }) =>
	shown ? [['span', { class: `badge badge-sm badge-${kind}` }, text]] : [];

/**
 * The editor's own look of a field: what `renderHTML` gives, plus a button removing it, switched
 * off with `locked` (the reason, as its tooltip) for a required field.
 */
export function fieldView({
	dom,
	removeLabel,
	locked,
	remove
}: {
	dom: HTMLElement;
	removeLabel: string;
	locked: string | undefined;
	remove: () => void;
}) {
	const button = document.createElement('button');
	button.type = 'button';
	button.className = 'document-field-remove btn btn-ghost btn-xs btn-square';
	button.title = locked ?? removeLabel;
	button.setAttribute('aria-label', removeLabel);
	if (locked) {
		button.disabled = true;
		button.setAttribute('aria-description', locked);
	}
	const icon = document.createElement('i');
	icon.className = 'ph-duotone ph-trash';
	icon.setAttribute('aria-hidden', 'true');
	button.append(icon);
	// the press stays with the button, not ProseMirror's node selection
	button.addEventListener('mousedown', (event) => event.preventDefault());
	button.addEventListener('click', remove);
	dom.append(button);
	// a box, not text: the browser must not edit inside it, nor ProseMirror re-read it
	dom.contentEditable = 'false';
	return {
		dom,
		ignoreMutation: () => true,
		stopEvent: (event: Event) =>
			event.target instanceof globalThis.Node && button.contains(event.target)
	};
}

type FieldOptions = {
	requiredLabel: string;
	conditional: string;
	guardianLabel: string;
	removeLabel: string;
	requiredLockedLabel: string;
};

/**
 * A field, shown as a chip; its settings are edited in the panel beside the editor. `inline`: a
 * one-line text, number or date inside a sentence (`documentInlineField`), else a block of its own.
 */
const fieldNode = (inline: boolean) =>
	Node.create<FieldOptions>({
		name: inline ? 'documentInlineField' : 'documentField',
		group: inline ? 'inline' : 'block',
		inline,
		atom: true,
		selectable: true,
		draggable: true,
		addOptions: () => ({
			requiredLabel: '',
			conditional: '',
			guardianLabel: '',
			removeLabel: '',
			requiredLockedLabel: ''
		}),
		addAttributes: () => ({
			...fieldAttrs(
				'fieldId',
				'fieldType',
				'label',
				'help',
				'condition',
				'multiple',
				'options',
				'multiline',
				'maxLength',
				'integer',
				'min',
				'max',
				'guardianConsent'
			),
			required: { default: false, rendered: false }
		}),
		// all attributes travel as one JSON value: plain HTML attributes would lose the options
		parseHTML: () => [
			{ tag: `${inline ? 'span' : 'div'}[data-document-field]`, getAttrs: fieldAttrsFrom }
		],
		renderHTML({ node, HTMLAttributes }) {
			const type: FieldType = node.attrs.fieldType ?? 'checkbox';
			return [
				inline ? 'span' : 'div',
				mergeAttributes(HTMLAttributes, {
					'data-document-field': JSON.stringify(node.attrs),
					class: inline ? 'document-field document-field-inline' : 'document-field'
				}),
				['i', { class: `ph-duotone ph-${FIELD_TYPE_ICONS[type]}`, 'aria-hidden': 'true' }],
				['span', { class: 'document-field-label' }, node.attrs.label ?? ''],
				...badgeIf({
					shown: node.attrs.guardianConsent,
					kind: 'secondary',
					text: this.options.guardianLabel
				}),
				...badgeIf({
					shown: node.attrs.required,
					kind: 'warning',
					text: this.options.requiredLabel
				}),
				...badgeIf({
					shown: node.attrs.condition,
					kind: 'info',
					text: this.options.conditional
				})
			];
		},
		// one plugin for both field nodes
		addProseMirrorPlugins: () => (inline ? [] : [keepRequiredFields()]),
		addNodeView() {
			return ({ node, getPos, editor }) => {
				const spec = this.type.spec.toDOM?.(node);
				const { dom } = spec
					? DOMSerializer.renderSpec(document, spec)
					: { dom: document.createElement(inline ? 'span' : 'div') };
				if (!(dom instanceof HTMLElement)) return { dom };
				return fieldView({
					dom,
					removeLabel: this.options.removeLabel,
					locked: node.attrs.required === true ? this.options.requiredLockedLabel : undefined,
					remove: () => {
						const pos = getPos();
						if (typeof pos !== 'number') return;
						editor
							.chain()
							.focus()
							.deleteRange({ from: pos, to: pos + node.nodeSize })
							.run();
					}
				});
			};
		}
	});

const DocumentField = fieldNode(false);
const DocumentInlineField = fieldNode(true);

/**
 * Text shown only while its condition holds (`documentInfo`): any blocks, fields included, under a
 * header naming it. Selected by putting the cursor in it; the panel then edits its condition.
 */
const DocumentInfo = Node.create<{ title: string; conditional: string }>({
	name: 'documentInfo',
	group: 'block',
	content: 'block+',
	defining: true,
	draggable: true,
	addOptions: () => ({ title: '', conditional: '' }),
	addAttributes: () => ({ ...fieldAttrs('infoId', 'condition') }),
	parseHTML: () => [
		{
			tag: 'div[data-document-info]',
			contentElement: '.document-info-body',
			getAttrs: (element) => jsonAttrsFrom(element.dataset.documentInfo)
		}
	],
	renderHTML({ node, HTMLAttributes }) {
		return [
			'div',
			mergeAttributes(HTMLAttributes, {
				'data-document-info': JSON.stringify(node.attrs),
				class: 'document-info'
			}),
			[
				'div',
				{ class: 'document-info-header', contenteditable: 'false', 'data-drag-handle': '' },
				['i', { class: 'ph-duotone ph-info', 'aria-hidden': 'true' }],
				['span', {}, this.options.title],
				...badgeIf({ shown: node.attrs.condition, kind: 'info', text: this.options.conditional })
			],
			['div', { class: 'document-info-body' }, 0]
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
	requiredLabel,
	conditionalLabel,
	guardianLabel,
	removeLabel,
	requiredLockedLabel,
	infoTitle
}: {
	placeholder: string;
	/** The header of an info block. */
	infoTitle: string;
	requiredLabel: string;
	conditionalLabel: string;
	/** The badge of a guardian consent field. */
	guardianLabel: string;
	/** The name of the button removing a field. */
	removeLabel: string;
	/** Why a required field cannot be removed, on its switched-off button. */
	requiredLockedLabel: string;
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
		...[DocumentField, DocumentInlineField].map((node) =>
			node.configure({
				requiredLabel,
				conditional: conditionalLabel,
				guardianLabel,
				removeLabel,
				requiredLockedLabel
			})
		),
		DocumentInfo.configure({ title: infoTitle, conditional: conditionalLabel }),
		DocumentPlaceholder,
		DocumentLink,
		Dropcursor,
		Gapcursor,
		UndoRedo,
		Placeholder.configure({ placeholder })
	];
}
