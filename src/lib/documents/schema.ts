import { z } from 'zod';
import { nodeSchemaOf, walk, type GuideDocument, type GuideNode } from '#lib/guide/document';
import { conditionSchema, fieldsReadBy, isConditionTooDeep, type Condition } from './conditions';
import { FIELD_MEANINGS, type FieldMeaning } from './meanings';

/**
 * A document's content: a TipTap document of the guide's nodes plus sections, fields, placeholders
 * and links to reference documents. Field ids stay the same across versions, so answers and
 * conditions survive an edit of the text.
 */

export const DOCUMENT_KINDS = ['SIGNED', 'REFERENCE'] as const;
export type DocumentKind = (typeof DOCUMENT_KINDS)[number];

/** What the placeholders print, filled per person on display and in the PDF. */
export const DOCUMENT_PLACEHOLDERS = [
	'Name',
	'Geburtsdatum',
	'Adresse',
	'Konferenz',
	'Konferenzbeginn',
	'Konferenzende',
	'Gebühr',
	'Bankverbindung',
	'Postanschrift'
] as const;
export type DocumentPlaceholder = (typeof DOCUMENT_PLACEHOLDERS)[number];

export const FIELD_TYPES = ['checkbox', 'choice', 'text', 'number', 'date'] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

const isoDay = z.iso.date();

const fieldBase = {
	fieldId: z.uuid(),
	label: z.string().trim().min(1).max(2000),
	help: z.string().max(4000).optional(),
	required: z.boolean(),
	condition: conditionSchema.optional(),
	meaning: z.enum(FIELD_MEANINGS).optional()
};

const optionSchema = z.strictObject({
	optionId: z.uuid(),
	label: z.string().trim().min(1).max(500),
	meaning: z.enum(FIELD_MEANINGS).optional()
});

/** The attributes of a field node, by its type. */
export const fieldAttrsSchema = z.discriminatedUnion('fieldType', [
	z.strictObject({
		...fieldBase,
		fieldType: z.literal('checkbox'),
		consent: z.boolean().optional()
	}),
	z.strictObject({
		...fieldBase,
		fieldType: z.literal('choice'),
		multiple: z.boolean(),
		options: z.array(optionSchema).min(1).max(50)
	}),
	z.strictObject({
		...fieldBase,
		fieldType: z.literal('text'),
		multiline: z.boolean(),
		maxLength: z.int().min(1).max(10_000)
	}),
	z.strictObject({
		...fieldBase,
		fieldType: z.literal('number'),
		integer: z.boolean(),
		min: z.number().optional(),
		max: z.number().optional()
	}),
	z.strictObject({
		...fieldBase,
		fieldType: z.literal('date'),
		min: isoDay.optional(),
		max: isoDay.optional()
	})
]);
export type DocumentField = z.infer<typeof fieldAttrsSchema>;

export const sectionAttrsSchema = z.strictObject({
	sectionId: z.uuid(),
	title: z.string().trim().max(500),
	condition: conditionSchema.optional()
});
export type DocumentSectionAttrs = z.infer<typeof sectionAttrsSchema>;

const placeholderAttrsSchema = z.strictObject({ name: z.enum(DOCUMENT_PLACEHOLDERS) });
const linkAttrsSchema = z.strictObject({
	documentId: z.string().min(1).max(100),
	label: z.string().max(500).optional()
});

export const DOCUMENT_NODES = [
	'documentSection',
	'documentField',
	'placeholder',
	'documentLink'
] as const;

const TEXT_NODES = [
	'doc',
	'paragraph',
	'text',
	'heading',
	'bulletList',
	'orderedList',
	'listItem',
	'blockquote',
	'horizontalRule',
	'hardBreak',
	'callout'
] as const;
const MARKS = ['bold', 'italic', 'underline', 'strike', 'link'] as const;
const MAX_DEPTH = 30;

export type DocumentContent = GuideDocument;

const nodeSchema = nodeSchemaOf([...TEXT_NODES, ...DOCUMENT_NODES], MARKS);

/** A section of a document with the fields inside it, in order. */
export type ParsedSection = DocumentSectionAttrs & {
	/** Text before the first section forms an implicit one, which has no id of its own. */
	implicit: boolean;
	fields: DocumentField[];
	/** The reference documents the section's text links. */
	linkedDocumentIds: string[];
};

function depthOf(node: GuideNode | GuideDocument): number {
	return 1 + Math.max(0, ...(node.content ?? []).map(depthOf));
}

export const IMPLICIT_SECTION_ID = '00000000-0000-0000-0000-000000000000';

/**
 * The sections of a document with their fields, as `documentContentSchema` checked them. Text
 * outside every section belongs to the implicit first one; it is left out when it holds nothing.
 */
export function sectionsOf(content: DocumentContent): ParsedSection[] {
	const implicit: ParsedSection = {
		sectionId: IMPLICIT_SECTION_ID,
		title: '',
		implicit: true,
		fields: [],
		linkedDocumentIds: []
	};
	let implicitUsed = false;
	const sections: ParsedSection[] = [];
	const collect = (node: GuideNode, into: ParsedSection) => {
		if (node.type === 'documentField') {
			const field = fieldAttrsSchema.safeParse(node.attrs);
			if (field.success) into.fields.push(field.data);
		}
		if (node.type === 'documentLink') {
			const link = linkAttrsSchema.safeParse(node.attrs);
			if (link.success && !into.linkedDocumentIds.includes(link.data.documentId))
				into.linkedDocumentIds.push(link.data.documentId);
		}
	};
	for (const node of content.content ?? []) {
		if (node.type === 'documentSection') {
			const attrs = sectionAttrsSchema.safeParse(node.attrs);
			if (!attrs.success) continue;
			const section: ParsedSection = {
				...attrs.data,
				implicit: false,
				fields: [],
				linkedDocumentIds: []
			};
			walk(node, (child) => collect(child, section));
			sections.push(section);
			continue;
		}
		implicitUsed = true;
		collect(node, implicit);
		walk(node, (child) => collect(child, implicit));
	}
	return implicitUsed ? [implicit, ...sections] : sections;
}

/** Every field of a document, in order. */
export const fieldsOf = (content: DocumentContent) => sectionsOf(content).flatMap((s) => s.fields);

/** The reference documents a document links, each once. */
export const linkedDocumentIdsOf = (content: DocumentContent) => [
	...new Set(sectionsOf(content).flatMap((s) => s.linkedDocumentIds))
];

/** The meanings a document's fields and options carry. */
export function meaningsOf(content: DocumentContent): FieldMeaning[] {
	const found = new Set<FieldMeaning>();
	for (const field of fieldsOf(content)) {
		if (field.meaning) found.add(field.meaning);
		if (field.fieldType === 'choice')
			for (const option of field.options) if (option.meaning) found.add(option.meaning);
	}
	return [...found];
}

export type ContentIssue =
	| { code: 'tooDeep' }
	| { code: 'tooLong' }
	| { code: 'nestedSection' }
	| { code: 'badAttributes'; node: string }
	| { code: 'duplicateId'; id: string }
	| { code: 'conditionTooDeep'; id: string }
	| { code: 'conditionReadsLaterField'; id: string; field: string }
	| { code: 'conditionReadsUnknownField'; id: string; field: string }
	| { code: 'boundsReversed'; id: string }
	| { code: 'fieldsInReference' }
	| { code: 'meaningOnWrongType'; id: string };

const ATTRS_OF: Record<(typeof DOCUMENT_NODES)[number], z.ZodType> = {
	documentSection: sectionAttrsSchema,
	documentField: fieldAttrsSchema,
	placeholder: placeholderAttrsSchema,
	documentLink: linkAttrsSchema
};

const isDocumentNode = (type: string): type is (typeof DOCUMENT_NODES)[number] =>
	(DOCUMENT_NODES as readonly string[]).includes(type);

/** Nodes with attributes of the wrong shape, and sections inside others. */
function shapeIssues(content: DocumentContent): ContentIssue[] {
	const issues: ContentIssue[] = [];
	const topLevel = new Set(content.content ?? []);
	walk(content, (node) => {
		if (isDocumentNode(node.type) && !ATTRS_OF[node.type].safeParse(node.attrs).success)
			issues.push({ code: 'badAttributes', node: node.type });
		if (node.type === 'documentSection' && !topLevel.has(node))
			issues.push({ code: 'nestedSection' });
	});
	return issues;
}

/** Ids of sections, fields and options used twice. */
function duplicateIds({
	sections,
	fields
}: {
	sections: readonly ParsedSection[];
	fields: readonly DocumentField[];
}): ContentIssue[] {
	const ids = [
		...sections.filter((s) => !s.implicit).map((s) => s.sectionId),
		...fields.flatMap((f) => [
			f.fieldId,
			...(f.fieldType === 'choice' ? f.options.map((o) => o.optionId) : [])
		])
	];
	return ids.flatMap((id, index): ContentIssue[] =>
		ids.indexOf(id) < index ? [{ code: 'duplicateId', id }] : []
	);
}

/** A field's own problems: bounds the wrong way round, a meaning on a field that cannot carry it. */
function fieldIssues(field: DocumentField): ContentIssue[] {
	const issues: ContentIssue[] = [];
	const bounded = field.fieldType === 'number' || field.fieldType === 'date';
	if (bounded && field.min !== undefined && field.max !== undefined && field.min > field.max)
		issues.push({ code: 'boundsReversed', id: field.fieldId });
	if (field.meaning && field.fieldType !== 'checkbox')
		issues.push({ code: 'meaningOnWrongType', id: field.fieldId });
	return issues;
}

/** Conditions too deep, or reading fields that do not exist or come later. */
function conditionIssues({
	sections,
	fieldIds
}: {
	sections: readonly ParsedSection[];
	fieldIds: ReadonlySet<string>;
}): ContentIssue[] {
	const issues: ContentIssue[] = [];
	const before = new Set<string>();
	const check = (id: string, condition: Condition | undefined) => {
		if (!condition) return;
		if (isConditionTooDeep(condition)) issues.push({ code: 'conditionTooDeep', id });
		for (const field of fieldsReadBy(condition)) {
			if (!fieldIds.has(field)) issues.push({ code: 'conditionReadsUnknownField', id, field });
			else if (!before.has(field)) issues.push({ code: 'conditionReadsLaterField', id, field });
		}
	};
	for (const section of sections) {
		check(section.sectionId, section.condition);
		for (const field of section.fields) {
			check(field.fieldId, field.condition);
			before.add(field.fieldId);
		}
	}
	return issues;
}

/** What is wrong with a document beyond its node shapes; nothing for a sound one. */
export function contentIssues({
	content,
	kind
}: {
	content: DocumentContent;
	kind: DocumentKind;
}): ContentIssue[] {
	if (depthOf(content) > MAX_DEPTH) return [{ code: 'tooDeep' }];
	if (JSON.stringify(content).length > 2_000_000) return [{ code: 'tooLong' }];
	const shapes = shapeIssues(content);
	if (shapes.length > 0) return shapes;

	const sections = sectionsOf(content);
	const fields = sections.flatMap((s) => s.fields);
	const fieldIds = new Set(fields.map((f) => f.fieldId));
	return [
		...(kind === 'REFERENCE' && fields.length > 0 ? [{ code: 'fieldsInReference' as const }] : []),
		...duplicateIds({ sections, fields }),
		...conditionIssues({ sections, fieldIds }),
		...fields.flatMap(fieldIssues)
	];
}

/** A document's content as the API stores it: known nodes only, sound ids and conditions. */
export const documentContentSchemaFor = (kind: DocumentKind) =>
	z
		.object({ type: z.literal('doc'), content: z.array(nodeSchema).optional() })
		.superRefine((content, ctx) => {
			for (const issue of contentIssues({ content, kind }))
				ctx.addIssue({ code: 'custom', message: issue.code, params: issue });
		});

/** The issues that make content unreadable to the editor; a draft may have any other. */
const STRUCTURAL_ISSUES: ReadonlySet<ContentIssue['code']> = new Set([
	'tooDeep',
	'tooLong',
	'nestedSection',
	'badAttributes'
]);

/**
 * A draft as the API stores it: known nodes in sound shapes. What only publishing needs (unique
 * ids, conditions on earlier fields) may still be wrong while the team writes.
 */
export const draftContentSchema = z
	.object({ type: z.literal('doc'), content: z.array(nodeSchema).optional() })
	.superRefine((content, ctx) => {
		for (const issue of contentIssues({ content, kind: 'SIGNED' }))
			if (STRUCTURAL_ISSUES.has(issue.code))
				ctx.addIssue({ code: 'custom', message: issue.code, params: issue });
	});

/**
 * Stored content (a published version, a template) as a document. It was checked when it was
 * written; what no longer reads as one (never expected) becomes an empty document.
 */
export function parseDocumentContent(value: unknown): DocumentContent {
	const parsed = z
		.object({ type: z.literal('doc'), content: z.array(nodeSchema).optional() })
		.safeParse(value);
	return parsed.success ? parsed.data : { type: 'doc', content: [] };
}

export const EMPTY_DOCUMENT_CONTENT: DocumentContent = {
	type: 'doc',
	content: [{ type: 'paragraph' }]
};

/**
 * A copy of the content whose links to other documents point where `target` says: copying
 * templates into a conference points their links at the conference's copies. Links `target`
 * knows nothing of stay as they are.
 */
export function mapDocumentLinks({
	content,
	target
}: {
	content: DocumentContent;
	target: (documentId: string) => string | undefined;
}): DocumentContent {
	const map = (node: GuideNode): GuideNode => {
		const mapped = node.content ? { ...node, content: node.content.map(map) } : node;
		const documentId = node.attrs?.documentId;
		if (node.type !== 'documentLink' || typeof documentId !== 'string') return mapped;
		return { ...mapped, attrs: { ...node.attrs, documentId: target(documentId) ?? documentId } };
	};
	return { ...content, content: content.content?.map(map) };
}

/** A conference's copy of each template; later rows win, so fresh copies beat earlier ones. */
export function copiesByTemplate(copies: readonly { id: string; templateId: string | null }[]) {
	return new Map(
		copies.flatMap((copy) => (copy.templateId ? [[copy.templateId, copy.id] as const] : []))
	);
}
