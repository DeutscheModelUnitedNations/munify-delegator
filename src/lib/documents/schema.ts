import { z } from 'zod';
import { nodeSchemaOf, walk, type GuideDocument, type GuideNode } from '#lib/guide/document';
import { conditionSchema, fieldsReadBy, isConditionTooDeep, type Condition } from './conditions';

/**
 * A document's content: a TipTap document of the guide's nodes plus fields, placeholders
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

/** The field types that sit inside a sentence (`documentInlineField`); the others are blocks. */
export const INLINE_FIELD_TYPES = [
	'text',
	'number',
	'date'
] as const satisfies readonly FieldType[];
export const isInlineFieldType = (type: FieldType) =>
	(INLINE_FIELD_TYPES as readonly FieldType[]).includes(type);

const isoDay = z.iso.date();

const fieldBase = {
	fieldId: z.uuid(),
	label: z.string().trim().min(1).max(2000),
	help: z.string().max(4000).optional(),
	required: z.boolean(),
	condition: conditionSchema.optional(),
	/**
	 * Set by older texts, when marked fields made a document one guardians sign. Still accepted so
	 * they stay valid; nothing reads it: the document's `guardiansSign` setting decides now.
	 */
	guardianConsent: z.boolean().optional()
};

const optionSchema = z.strictObject({
	optionId: z.uuid(),
	label: z.string().trim().min(1).max(500)
});

/** The attributes of a field node, by its type. */
export const fieldAttrsSchema = z.discriminatedUnion('fieldType', [
	z.strictObject({
		...fieldBase,
		fieldType: z.literal('checkbox')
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

/** A field inside a sentence: the same attributes, of an inline type. */
const inlineFieldAttrsSchema = fieldAttrsSchema.refine(
	(field) => isInlineFieldType(field.fieldType) && !(field.fieldType === 'text' && field.multiline)
);

/**
 * A text block shown only while its condition holds (`documentInfo`). Fields inside it show only
 * while it does, on top of their own condition.
 */
export const infoAttrsSchema = z.strictObject({
	infoId: z.uuid(),
	condition: conditionSchema.optional()
});
export type DocumentInfo = z.infer<typeof infoAttrsSchema>;

const placeholderAttrsSchema = z.strictObject({ name: z.enum(DOCUMENT_PLACEHOLDERS) });
const linkAttrsSchema = z.strictObject({
	documentId: z.string().min(1).max(100),
	label: z.string().max(500).optional()
});

export const DOCUMENT_NODES = [
	'documentField',
	'documentInlineField',
	'documentInfo',
	'placeholder',
	'documentLink'
] as const;

/** The node types a field is stored as: a block, or inside a sentence. */
export const FIELD_NODES = ['documentField', 'documentInlineField'] as const;
export const isFieldNode = (type: string) => (FIELD_NODES as readonly string[]).includes(type);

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

function depthOf(node: GuideNode | GuideDocument): number {
	return 1 + Math.max(0, ...(node.content ?? []).map(depthOf));
}

/** Every field of a document, in order, as `documentContentSchema` checked them. */
export function fieldsOf(content: DocumentContent): DocumentField[] {
	return scopedFieldsOf(content).map(({ field }) => field);
}

/** Every info block of a document, in order. */
export function infosOf(content: DocumentContent): DocumentInfo[] {
	const infos: DocumentInfo[] = [];
	walk(content, (node) => {
		if (node.type !== 'documentInfo') return;
		const info = infoAttrsSchema.safeParse(node.attrs);
		if (info.success) infos.push(info.data);
	});
	return infos;
}

/**
 * Every field in order, with the conditions of the info blocks around it (outermost first): it
 * shows only while all of them and its own hold.
 */
export function scopedFieldsOf(
	content: DocumentContent
): { field: DocumentField; scope: Condition[] }[] {
	const found: { field: DocumentField; scope: Condition[] }[] = [];
	const visit = (nodes: readonly GuideNode[] | undefined, scope: Condition[]) => {
		for (const node of nodes ?? []) {
			if (isFieldNode(node.type)) {
				const field = fieldAttrsSchema.safeParse(node.attrs);
				if (field.success) found.push({ field: field.data, scope });
				continue;
			}
			if (node.type === 'documentInfo') {
				const info = infoAttrsSchema.safeParse(node.attrs);
				const condition = info.success ? info.data.condition : undefined;
				visit(node.content, condition ? [...scope, condition] : scope);
				continue;
			}
			visit(node.content, scope);
		}
	};
	visit(content.content, []);
	return found;
}

/** The reference documents a document links, each once. */
export function linkedDocumentIdsOf(content: DocumentContent): string[] {
	const ids = new Set<string>();
	walk(content, (node) => {
		if (node.type !== 'documentLink') return;
		const link = linkAttrsSchema.safeParse(node.attrs);
		if (link.success) ids.add(link.data.documentId);
	});
	return [...ids];
}

export type ContentIssue =
	| { code: 'tooDeep' }
	| { code: 'tooLong' }
	| { code: 'badAttributes'; node: string }
	| { code: 'duplicateId'; id: string }
	| { code: 'conditionTooDeep'; id: string }
	| { code: 'conditionReadsLaterField'; id: string; field: string }
	| { code: 'conditionReadsUnknownField'; id: string; field: string }
	| { code: 'boundsReversed'; id: string }
	| { code: 'fieldsInReference' };

const ATTRS_OF: Record<(typeof DOCUMENT_NODES)[number], z.ZodType> = {
	documentField: fieldAttrsSchema,
	documentInlineField: inlineFieldAttrsSchema,
	documentInfo: infoAttrsSchema,
	placeholder: placeholderAttrsSchema,
	documentLink: linkAttrsSchema
};

const isDocumentNode = (type: string): type is (typeof DOCUMENT_NODES)[number] =>
	(DOCUMENT_NODES as readonly string[]).includes(type);

/** Nodes with attributes of the wrong shape. */
function shapeIssues(content: DocumentContent): ContentIssue[] {
	const issues: ContentIssue[] = [];
	walk(content, (node) => {
		if (isDocumentNode(node.type) && !ATTRS_OF[node.type].safeParse(node.attrs).success)
			issues.push({ code: 'badAttributes', node: node.type });
	});
	return issues;
}

/** Ids of fields, options and info blocks used twice. */
function duplicateIds({
	fields,
	infos
}: {
	fields: readonly DocumentField[];
	infos: readonly DocumentInfo[];
}): ContentIssue[] {
	const ids = [
		...fields.flatMap((f) => [
			f.fieldId,
			...(f.fieldType === 'choice' ? f.options.map((o) => o.optionId) : [])
		]),
		...infos.map((info) => info.infoId)
	];
	return ids.flatMap((id, index): ContentIssue[] =>
		ids.indexOf(id) < index ? [{ code: 'duplicateId', id }] : []
	);
}

/** A field's own problems: bounds the wrong way round. */
function fieldIssues(field: DocumentField): ContentIssue[] {
	const issues: ContentIssue[] = [];
	const bounded = field.fieldType === 'number' || field.fieldType === 'date';
	if (bounded && field.min !== undefined && field.max !== undefined && field.min > field.max)
		issues.push({ code: 'boundsReversed', id: field.fieldId });
	return issues;
}

/**
 * Conditions of fields and info blocks too deep, or reading fields that do not exist or come later
 * (an info block reads the fields before it, not those inside).
 */
function conditionIssues(content: DocumentContent): ContentIssue[] {
	const fieldIds = new Set(fieldsOf(content).map((f) => f.fieldId));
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
	walk(content, (node) => {
		if (isFieldNode(node.type)) {
			const field = fieldAttrsSchema.safeParse(node.attrs);
			if (!field.success) return;
			check(field.data.fieldId, field.data.condition);
			before.add(field.data.fieldId);
		} else if (node.type === 'documentInfo') {
			const info = infoAttrsSchema.safeParse(node.attrs);
			if (info.success) check(info.data.infoId, info.data.condition);
		}
	});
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

	const fields = fieldsOf(content);
	const infos = infosOf(content);
	const conditional = fields.length > 0 || infos.length > 0;
	return [
		...(kind === 'REFERENCE' && conditional ? [{ code: 'fieldsInReference' as const }] : []),
		...duplicateIds({ fields, infos }),
		...conditionIssues(content),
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
