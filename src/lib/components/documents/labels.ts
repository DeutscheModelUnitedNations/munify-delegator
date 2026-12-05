import { m } from '#lib/paraglide/messages';
import { DOCUMENT_STATUSES, type DocumentStatus } from '#lib/documents/status';
import type { AnswerValue, Condition, ParticipationKind } from '#lib/documents/conditions';
import { toRuleList } from '#lib/documents/editing';
import type { DocumentStepKind } from '#lib/documents/steps';
import type {
	DocumentField,
	DocumentKind,
	DocumentPlaceholder,
	FieldType
} from '#lib/documents/schema';

/** The words for the documents' closed lists, shared by the team's and the participants' views. */

export const participationLabel: Record<ParticipationKind, () => string> = {
	DELEGATE: () => m.documentParticipationDelegate(),
	SINGLE: () => m.documentParticipationSingle(),
	SUPERVISOR: () => m.documentParticipationSupervisor()
};

/** The icon of each participation kind, as the dashboard's cards show the roles. */
export const participationIcon: Record<ParticipationKind, string> = {
	DELEGATE: 'users',
	SINGLE: 'user',
	SUPERVISOR: 'chalkboard-teacher'
};

export const documentKindLabel: Record<DocumentKind, () => string> = {
	SIGNED: () => m.documentKindSigned(),
	REFERENCE: () => m.documentKindReference()
};

export const fieldTypeLabel: Record<FieldType, () => string> = {
	checkbox: () => m.documentFieldTypeCheckbox(),
	choice: () => m.documentFieldTypeChoice(),
	text: () => m.documentFieldTypeText(),
	number: () => m.documentFieldTypeNumber(),
	date: () => m.documentFieldTypeDate()
};

/** An answer as the review and the team's views show it; "–" when there is none. */
export function answerLabel({
	field,
	value,
	locale
}: {
	field: DocumentField;
	value: AnswerValue | undefined;
	locale: string;
}): string {
	if (value === undefined || value === '' || (Array.isArray(value) && value.length === 0))
		return '–';
	switch (field.fieldType) {
		case 'checkbox':
			return value === true ? m.documentAnswerYes() : m.documentAnswerNo();
		case 'choice': {
			const chosen = Array.isArray(value) ? value : [String(value)];
			return field.options
				.filter((option) => chosen.includes(option.optionId))
				.map((option) => option.label)
				.join(', ');
		}
		case 'date':
			return typeof value === 'string'
				? new Date(`${value}T00:00:00Z`).toLocaleDateString(locale, { timeZone: 'UTC' })
				: String(value);
		case 'number':
			return typeof value === 'number' ? value.toLocaleString(locale) : String(value);
		default:
			return String(value);
	}
}

/** What a document's status is called (`#lib/documents/status`). */
export const documentStatusLabel: Record<DocumentStatus, () => string> = {
	NOT_REQUIRED: () => m.documentStatusNotRequired(),
	OPEN: () => m.documentStatusOpen(),
	IN_PROGRESS: () => m.documentStatusInProgress(),
	RESIGN: () => m.documentStatusResign(),
	AWAITING_GUARDIAN: () => m.documentStatusAwaitingGuardian(),
	IN_REVIEW: () => m.documentStatusInReview(),
	PROBLEM: () => m.documentStatusProblem(),
	COMPLETE: () => m.documentStatusComplete()
};

/** The badge a status is shown in. */
export const documentStatusBadge: Record<DocumentStatus, string> = {
	NOT_REQUIRED: 'badge-ghost',
	OPEN: 'badge-warning',
	IN_PROGRESS: 'badge-warning',
	RESIGN: 'badge-warning',
	AWAITING_GUARDIAN: 'badge-info',
	IN_REVIEW: 'badge-info',
	PROBLEM: 'badge-error',
	COMPLETE: 'badge-success'
};

/** Narrows a status the API answers as text; unknown ones read as open. */
export const asDocumentStatus = (value: string): DocumentStatus =>
	DOCUMENT_STATUSES.find((status) => status === value) ?? 'OPEN';

/** What each placeholder prints, as the editor lists them. */
export const placeholderMeaning: Record<DocumentPlaceholder, () => string> = {
	Name: m.documentPlaceholderName,
	Geburtsdatum: m.documentPlaceholderBirthday,
	Adresse: m.documentPlaceholderAddress,
	Konferenz: m.documentPlaceholderConference,
	Konferenzbeginn: m.documentPlaceholderStart,
	Konferenzende: m.documentPlaceholderEnd,
	Gebühr: m.documentPlaceholderFee,
	Bankverbindung: m.documentPlaceholderBankAccount,
	Postanschrift: m.documentPlaceholderPostalAddress
};

/**
 * A document's condition in a few words, for its badge: the one rule it has, or "only under a
 * condition" for more.
 */
export function conditionSummary(condition: Condition): string {
	const list = toRuleList(condition);
	const rule = list?.rules.length === 1 ? list.rules[0] : undefined;
	if (rule?.kind === 'minor')
		return rule.minor ? m.documentConditionMinorYes() : m.documentConditionMinorNo();
	if (rule?.kind === 'participation')
		return rule.participation.map((kind) => participationLabel[kind]()).join(', ');
	return m.documentConditional();
}

/** What a fixed step of the participants' flow does below the text the team writes for it. */
export const stepDescription: Record<DocumentStepKind, () => string> = {
	INFO: () => m.documentStepInfo(),
	DETAILS: () => m.documentStepDetails(),
	AGE: () => m.documentStepAge(),
	GUARDIAN_SHEET: () => m.documentStepGuardianSheet(),
	GUARDIAN_POST: () => m.documentStepGuardianPost(),
	DONE: () => m.documentStepDone()
};
