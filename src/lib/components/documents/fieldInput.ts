import type { AnswerValue } from '#lib/documents/conditions';
import type { DocumentField } from '#lib/documents/schema';

/** The attributes of the `<input>` a text, number or date field is answered in. */
export function inputAttrsOf(field: DocumentField) {
	switch (field.fieldType) {
		case 'number':
			return { type: 'number', step: field.integer ? 1 : 'any', min: field.min, max: field.max };
		case 'date':
			return { type: 'date', min: field.min, max: field.max };
		case 'text':
			return { type: 'text', maxlength: field.maxLength };
		default:
			return {};
	}
}

/** What the input shows of an answer: numbers for a number field, text otherwise. */
export function inputValueOf({
	field,
	value
}: {
	field: DocumentField;
	value: AnswerValue | undefined;
}): string | number {
	if (field.fieldType === 'number') return typeof value === 'number' ? value : '';
	return typeof value === 'string' ? value : '';
}

/** The answer an input's raw text gives: nothing for an empty or unreadable one. */
export function answerFromInput({
	field,
	raw
}: {
	field: DocumentField;
	raw: string;
}): AnswerValue | undefined {
	if (raw.trim() === '') return undefined;
	if (field.fieldType !== 'number') return raw;
	const parsed = Number(raw);
	return Number.isFinite(parsed) ? parsed : undefined;
}

/** The options ticked, whether the choice takes one or several. */
export function selectedOptions(value: AnswerValue | undefined): string[] {
	if (Array.isArray(value)) return value;
	return typeof value === 'string' && value ? [value] : [];
}

/** The answer after ticking or unticking an option. */
export function toggledOption({
	field,
	selected,
	optionId
}: {
	field: DocumentField;
	selected: readonly string[];
	optionId: string;
}): AnswerValue | undefined {
	if (field.fieldType !== 'choice' || !field.multiple) return optionId;
	const next = selected.includes(optionId)
		? selected.filter((candidate) => candidate !== optionId)
		: [...selected, optionId];
	return next.length ? next : undefined;
}
