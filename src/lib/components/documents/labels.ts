import { m } from '#lib/paraglide/messages';
import { DOCUMENT_STATUSES, type DocumentStatus } from '#lib/documents/status';
import type { AnswerValue, ParticipationKind } from '#lib/documents/conditions';
import type { FieldMeaning } from '#lib/documents/meanings';
import type { DocumentField, DocumentKind, FieldType } from '#lib/documents/schema';

/** The words for the documents' closed lists, shared by the team's and the participants' views. */

export const participationLabel: Record<ParticipationKind, () => string> = {
	DELEGATE: () => m.documentParticipationDelegate(),
	SINGLE: () => m.documentParticipationSingle(),
	SUPERVISOR: () => m.documentParticipationSupervisor()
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

export const meaningLabel: Record<FieldMeaning, () => string> = {
	termsAccepted: () => m.documentMeaningTermsAccepted(),
	mediaPhoto: () => m.documentMeaningMediaPhoto(),
	mediaVideo: () => m.documentMeaningMediaVideo(),
	mediaByDmun: () => m.documentMeaningMediaByDmun(),
	mediaByOthers: () => m.documentMeaningMediaByOthers(),
	mediaInternal: () => m.documentMeaningMediaInternal(),
	mediaDocumentation: () => m.documentMeaningMediaDocumentation(),
	mediaPapers: () => m.documentMeaningMediaPapers(),
	mediaPress: () => m.documentMeaningMediaPress(),
	mediaWebsite: () => m.documentMeaningMediaWebsite(),
	mediaSocial: () => m.documentMeaningMediaSocial(),
	mediaSearch: () => m.documentMeaningMediaSearch(),
	mediaAdvertising: () => m.documentMeaningMediaAdvertising()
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
