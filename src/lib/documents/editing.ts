import type { GuideNode } from '#lib/guide/document';
import type { Condition, ParticipationKind } from './conditions';
import { walk } from '#lib/guide/document';
import {
	DOCUMENT_NODES,
	fieldAttrsSchema,
	infoAttrsSchema,
	isFieldNode,
	isInlineFieldType,
	type DocumentContent,
	type DocumentField,
	type DocumentInfo,
	type FieldType
} from './schema';

/**
 * What the team's editor needs beside the content model: new fields, the editor's
 * JSON brought back into the stored shape, and conditions as a flat list of rules the condition
 * builder can show.
 */

/** A field of the given type with sensible settings, labelled `label`. */
export function newField({
	fieldType,
	label,
	optionLabel,
	id = () => crypto.randomUUID()
}: {
	fieldType: FieldType;
	label: string;
	/** The first option's label, for a choice. */
	optionLabel: string;
	id?: () => string;
}): DocumentField {
	const base = { fieldId: id(), label, required: false };
	switch (fieldType) {
		case 'checkbox':
			return { ...base, fieldType };
		case 'choice':
			return {
				...base,
				fieldType,
				multiple: false,
				options: [{ optionId: id(), label: optionLabel }]
			};
		case 'text':
			return { ...base, fieldType, multiline: false, maxLength: 500 };
		case 'number':
			return { ...base, fieldType, integer: true, min: 0 };
		case 'date':
			return { ...base, fieldType };
	}
}

/** Attributes without the null ones TipTap writes for unset attributes. */
export const withoutNulls = (attrs: Record<string, unknown>) =>
	Object.fromEntries(
		Object.entries(attrs).filter(([, value]) => value !== null && value !== undefined)
	);

const isDocumentNode = (type: string) => (DOCUMENT_NODES as readonly string[]).includes(type);

/**
 * The editor's JSON in the stored shape: TipTap writes every declared attribute of a node, unset
 * ones as null, while the stored content leaves them out.
 */
export function fromEditorJson(content: DocumentContent): DocumentContent {
	const clean = (node: GuideNode): GuideNode => {
		const children = node.content ? { content: node.content.map(clean) } : {};
		if (!isDocumentNode(node.type) || !node.attrs) return { ...node, ...children };
		return { ...node, attrs: withoutNulls(node.attrs), ...children };
	};
	return { ...content, content: content.content?.map(clean) };
}

/** A new info block's attributes: shown always until it gets a condition. */
export const newInfo = (id: () => string = () => crypto.randomUUID()): DocumentInfo => ({
	infoId: id()
});

/** Whether a field of this kind may sit inside a sentence (a one-line text, a number, a date). */
export const canBeInline = (field: DocumentField) =>
	isInlineFieldType(field.fieldType) && !(field.fieldType === 'text' && field.multiline);

/**
 * The fields before a node, which its condition may read: a field's or an info block's (whose
 * own fields come after it).
 */
export function fieldsBefore({
	content,
	id
}: {
	content: DocumentContent;
	/** A field's or an info block's id. */
	id: string;
}): DocumentField[] {
	const fields: DocumentField[] = [];
	let reached = false;
	walk(content, (node) => {
		if (reached) return;
		if (isFieldNode(node.type)) {
			const field = fieldAttrsSchema.safeParse(node.attrs);
			if (!field.success) return;
			if (field.data.fieldId === id) reached = true;
			else fields.push(field.data);
		} else if (node.type === 'documentInfo') {
			const info = infoAttrsSchema.safeParse(node.attrs);
			if (info.success && info.data.infoId === id) reached = true;
		}
	});
	return fields;
}

/** One line of the condition builder. */
export type ConditionRule =
	| { kind: 'minor'; minor: boolean }
	| { kind: 'participation'; participation: ParticipationKind[] }
	| { kind: 'filled'; field: string; filled: boolean }
	| { kind: 'includes'; field: string; optionId: string };

export type RuleList = { mode: 'all' | 'any'; rules: ConditionRule[] };

function ruleOf(condition: Condition): ConditionRule | undefined {
	if ('minor' in condition) return { kind: 'minor', minor: condition.minor };
	if ('participation' in condition)
		return { kind: 'participation', participation: condition.participation };
	if ('filled' in condition)
		return { kind: 'filled', field: condition.field, filled: condition.filled };
	if ('includes' in condition)
		return { kind: 'includes', field: condition.field, optionId: condition.includes };
	return undefined;
}

/**
 * The condition as the builder shows it: rules joined by all or any. Undefined for a condition the
 * builder cannot show (nested, negated, `equals`); the editor then shows it read only.
 */
export function toRuleList(condition: Condition | undefined): RuleList | undefined {
	if (!condition) return { mode: 'all', rules: [] };
	const single = ruleOf(condition);
	if (single) return { mode: 'all', rules: [single] };
	const [mode, children] =
		'all' in condition
			? ['all' as const, condition.all]
			: 'any' in condition
				? ['any' as const, condition.any]
				: [];
	if (!mode || !children) return undefined;
	const rules = children.map(ruleOf);
	return rules.every((rule) => rule !== undefined) ? { mode, rules } : undefined;
}

function conditionOf(rule: ConditionRule): Condition {
	switch (rule.kind) {
		case 'minor':
			return { minor: rule.minor };
		case 'participation':
			return { participation: rule.participation };
		case 'filled':
			return { field: rule.field, filled: rule.filled };
		case 'includes':
			return { field: rule.field, includes: rule.optionId };
	}
}

/** The stored condition of a rule list; undefined for no rules (always shown). */
export function fromRuleList(list: RuleList): Condition | undefined {
	const usable = list.rules.filter(
		(rule) => rule.kind !== 'participation' || rule.participation.length > 0
	);
	if (usable.length === 0) return undefined;
	if (usable.length === 1) return conditionOf(usable[0]);
	const conditions = usable.map(conditionOf);
	return list.mode === 'all' ? { all: conditions } : { any: conditions };
}

const firstOption = (field: DocumentField | undefined) =>
	field?.fieldType === 'choice' ? field.options[0] : undefined;

/** Whether a rule of the kind can be made: answer rules need a field before the node to read. */
export function ruleKindAvailable({
	kind,
	fields
}: {
	kind: ConditionRule['kind'];
	fields: readonly DocumentField[];
}) {
	if (kind === 'filled') return fields.length > 0;
	if (kind === 'includes') return fields.some((field) => firstOption(field));
	return true;
}

/** A new rule of a kind, reading the first field it can; undefined when there is none. */
export function ruleOfKind({
	kind,
	fields
}: {
	kind: ConditionRule['kind'];
	fields: readonly DocumentField[];
}): ConditionRule | undefined {
	switch (kind) {
		case 'minor':
			return { kind, minor: true };
		case 'participation':
			return { kind, participation: ['DELEGATE'] };
		case 'filled':
			return fields[0] ? { kind, field: fields[0].fieldId, filled: true } : undefined;
		case 'includes': {
			const field = fields.find((candidate) => firstOption(candidate));
			const option = firstOption(field);
			return field && option
				? { kind, field: field.fieldId, optionId: option.optionId }
				: undefined;
		}
	}
}

/** An "includes" rule moved to another choice field, at its first option. */
export function includesOnField({
	rule,
	field
}: {
	rule: Extract<ConditionRule, { kind: 'includes' }>;
	field: DocumentField | undefined;
}): ConditionRule | undefined {
	const option = firstOption(field);
	return field && option ? { ...rule, field: field.fieldId, optionId: option.optionId } : undefined;
}

/** A participation rule with one kind of participation added or taken out. */
export function toggledParticipation({
	rule,
	kind
}: {
	rule: Extract<ConditionRule, { kind: 'participation' }>;
	kind: ParticipationKind;
}): ConditionRule {
	const participation = rule.participation.includes(kind)
		? rule.participation.filter((candidate) => candidate !== kind)
		: [...rule.participation, kind];
	return { ...rule, participation };
}

type ChoiceOption = Extract<DocumentField, { fieldType: 'choice' }>['options'][number];

/** The options with one relabelled. */
export function withOption({
	options,
	index,
	label
}: {
	options: readonly ChoiceOption[];
	index: number;
	label: string;
}): ChoiceOption[] {
	return options.map((option, i) => (i === index ? { ...option, label } : option));
}

/** The fields before the selected field, which its condition may read. */
export function fieldsBeforeSelection({
	content,
	id
}: {
	content: DocumentContent | undefined;
	id: string | undefined;
}) {
	return id && content ? fieldsBefore({ content, id }) : [];
}
