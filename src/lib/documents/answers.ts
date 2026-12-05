import { z } from 'zod';
import {
	evaluate,
	isFilled,
	type AnswerValue,
	type Answers,
	type DocumentFacts
} from './conditions';
import type { FieldMeaning } from './meanings';
import { sectionsOf, type DocumentContent, type DocumentField, type ParsedSection } from './schema';

/** A section as it shows for one person: only when its condition holds, with the fields that do. */
export type VisibleSection = Omit<ParsedSection, 'fields'> & { fields: DocumentField[] };

/**
 * What a person sees of a document, and their answers to it. Conditions read earlier fields'
 * answers, so a hidden field's answer is dropped before later conditions see it: ticking a box
 * and unticking it again takes back what it opened.
 */
export function visibleDocument({
	content,
	facts,
	answers
}: {
	content: DocumentContent;
	facts: DocumentFacts;
	answers: Answers;
}): { sections: VisibleSection[]; answers: Record<string, AnswerValue> } {
	const kept: Record<string, AnswerValue> = {};
	const sections: VisibleSection[] = [];
	for (const section of sectionsOf(content)) {
		if (!evaluate({ condition: section.condition, facts, answers: kept })) continue;
		const fields: DocumentField[] = [];
		for (const field of section.fields) {
			if (!evaluate({ condition: field.condition, facts, answers: kept })) continue;
			fields.push(field);
			const value = answers[field.fieldId];
			if (value !== undefined) kept[field.fieldId] = value;
		}
		sections.push({ ...section, fields });
	}
	return { sections, answers: kept };
}

export type AnswerIssue = { fieldId: string; code: 'required' | 'invalid' };

const isDay = (value: string) => z.iso.date().safeParse(value).success;

type FieldOf<T extends DocumentField['fieldType']> = Extract<DocumentField, { fieldType: T }>;

/** Whether a value lies within the optional bounds. */
const withinBounds = <T extends number | string>({
	value,
	min,
	max
}: {
	value: T;
	min?: T;
	max?: T;
}) => (min === undefined || value >= min) && (max === undefined || value <= max);

function choiceFits({ field, value }: { field: FieldOf<'choice'>; value: AnswerValue }) {
	const ids = new Set(field.options.map((o) => o.optionId));
	if (!field.multiple) return typeof value === 'string' && ids.has(value);
	return (
		Array.isArray(value) && new Set(value).size === value.length && value.every((id) => ids.has(id))
	);
}

function numberFits({ field, value }: { field: FieldOf<'number'>; value: AnswerValue }) {
	if (typeof value !== 'number' || !Number.isFinite(value)) return false;
	if (field.integer && !Number.isInteger(value)) return false;
	return withinBounds({ value, min: field.min, max: field.max });
}

const dateFits = ({ field, value }: { field: FieldOf<'date'>; value: AnswerValue }) =>
	typeof value === 'string' &&
	isDay(value) &&
	withinBounds({ value, min: field.min, max: field.max });

/** Whether a value fits the field, regardless of whether one is required. */
function valueFits({ field, value }: { field: DocumentField; value: AnswerValue }) {
	switch (field.fieldType) {
		case 'checkbox':
			return typeof value === 'boolean';
		case 'choice':
			return choiceFits({ field, value });
		case 'text':
			return typeof value === 'string' && value.length <= field.maxLength;
		case 'number':
			return numberFits({ field, value });
		case 'date':
			return dateFits({ field, value });
	}
}

/**
 * Whether a required field is answered: a required checkbox has to be ticked (it is an "I accept"
 * box), every other field filled.
 */
function answered({ field, value }: { field: DocumentField; value: AnswerValue | undefined }) {
	if (field.fieldType === 'checkbox') return value === true;
	return isFilled(value);
}

/** What keeps the answers from being signed; nothing once they are complete. */
export function answerIssues({
	content,
	facts,
	answers
}: {
	content: DocumentContent;
	facts: DocumentFacts;
	answers: Answers;
}): AnswerIssue[] {
	const visible = visibleDocument({ content, facts, answers });
	const issues: AnswerIssue[] = [];
	for (const field of visible.sections.flatMap((s) => s.fields)) {
		const value = visible.answers[field.fieldId];
		if (value !== undefined && !valueFits({ field, value }))
			issues.push({ fieldId: field.fieldId, code: 'invalid' });
		else if (field.required && !answered({ field, value }))
			issues.push({ fieldId: field.fieldId, code: 'required' });
	}
	return issues;
}

const answerValueSchema = z.union([
	z.boolean(),
	z.number(),
	z.string().max(10_000),
	z.array(z.string().max(100)).max(50)
]);

/** Answers as they arrive, before the document checks them. */
export const rawAnswersSchema = z.record(z.string().max(100), answerValueSchema);

/**
 * The answers a signature takes: the visible fields' answers only, each fitting its field, every
 * required one given. Issues are on the field's id.
 */
export const answersSchemaFor = ({
	content,
	facts
}: {
	content: DocumentContent;
	facts: DocumentFacts;
}) =>
	rawAnswersSchema
		.superRefine((answers, ctx) => {
			for (const issue of answerIssues({ content, facts, answers }))
				ctx.addIssue({ code: 'custom', message: issue.code, path: [issue.fieldId] });
		})
		.transform((answers) => visibleDocument({ content, facts, answers }).answers);

/** The meanings one answer agrees to: a ticked box's, or the chosen options'. */
function meaningsChosen({
	field,
	value
}: {
	field: DocumentField;
	value: AnswerValue | undefined;
}): FieldMeaning[] {
	if (field.fieldType === 'checkbox') return field.meaning && value === true ? [field.meaning] : [];
	if (field.fieldType !== 'choice') return [];
	const chosen = Array.isArray(value) ? value : [value];
	return field.options.flatMap((option) =>
		option.meaning && chosen.includes(option.optionId) ? [option.meaning] : []
	);
}

/** The meanings a person agreed to: ticked boxes and chosen options that carry one. */
export function agreedMeaningsOf({
	content,
	answers
}: {
	content: DocumentContent;
	answers: Answers;
}): FieldMeaning[] {
	const agreed = new Set<FieldMeaning>();
	for (const field of sectionsOf(content).flatMap((s) => s.fields))
		for (const meaning of meaningsChosen({ field, value: answers[field.fieldId] }))
			agreed.add(meaning);
	return [...agreed];
}

/** The answers with one changed, without those it hides (an answer can hide fields after it). */
export function withAnswer({
	content,
	facts,
	answers,
	fieldId,
	value
}: {
	content: DocumentContent;
	facts: DocumentFacts;
	answers: Answers;
	fieldId: string;
	value: AnswerValue | undefined;
}): Answers {
	return visibleDocument({ content, facts, answers: { ...answers, [fieldId]: value } }).answers;
}
