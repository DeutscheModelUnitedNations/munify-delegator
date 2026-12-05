import { visibleDocument } from './answers';
import type { AnswerValue, DocumentFacts } from './conditions';
import type { FieldMeaning } from './meanings';
import { sectionsOf, type DocumentContent } from './schema';

/**
 * The answers a paper signature from before the digital documents stands for, for a `MIGRATED`
 * signature: every field carrying a meaning answered from what the person agreed to on paper
 * (`agreementDetail`, or the summary where no details were read). Fields without a meaning stay
 * unanswered; answers to fields hidden for the person are dropped.
 */
export function migratedAnswers({
	content,
	facts,
	agreed
}: {
	content: DocumentContent;
	facts: DocumentFacts;
	agreed: (meaning: FieldMeaning) => boolean;
}) {
	const answers: Record<string, AnswerValue> = {};
	for (const field of sectionsOf(content).flatMap((section) => section.fields)) {
		if (field.fieldType === 'checkbox' && field.meaning)
			answers[field.fieldId] = agreed(field.meaning);
		if (field.fieldType === 'choice') {
			const chosen = field.options
				.filter((option) => option.meaning && agreed(option.meaning))
				.map((option) => option.optionId);
			if (field.multiple) answers[field.fieldId] = chosen;
			else if (chosen[0]) answers[field.fieldId] = chosen[0];
		}
	}
	return visibleDocument({ content, facts, answers }).answers;
}

/** What the paper flow's media summary says of every media meaning, without details. */
export const agreedFromSummary = (
	status: 'NOT_SET' | 'ALLOWED_ALL' | 'PARTIALLY_ALLOWED' | 'NOT_ALLOWED'
) => status === 'ALLOWED_ALL';
