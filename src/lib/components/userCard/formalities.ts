import type { AdministrativestatusEnum } from '#lib/api/rumbleClient/client';
import { documentsStatusOf, type DocumentStatus } from '#lib/documents/status';

/** What has to be settled with a person before the conference: the fee and the documents. */
export type FormalityKey = 'paymentStatus' | 'documents';

export interface Formality {
	key: FormalityKey;
	state: 'done' | 'pending' | 'problem';
}

const PAYMENT: Record<AdministrativestatusEnum, Formality['state']> = {
	DONE: 'done',
	PENDING: 'pending',
	PROBLEM: 'problem',
	// flagged by automation: somebody has to look, as at a problem
	NEEDS_HUMAN_REVIEW: 'problem'
};

const DOCUMENTS: Record<DocumentStatus, Formality['state']> = {
	NOT_REQUIRED: 'done',
	COMPLETE: 'done',
	OPEN: 'pending',
	IN_PROGRESS: 'pending',
	RESIGN: 'pending',
	AWAITING_GUARDIAN: 'pending',
	// the team has to look
	IN_REVIEW: 'problem',
	PROBLEM: 'problem'
};

/**
 * What has to be settled for the person, in the order the card lists it: the payment (pending
 * without a row yet), and all their documents as one (`documentsStatusOf`).
 */
export function formalitiesOf({
	paymentStatus,
	documents
}: {
	paymentStatus: AdministrativestatusEnum | undefined;
	documents: readonly DocumentStatus[];
}): Formality[] {
	return [
		{ key: 'paymentStatus', state: PAYMENT[paymentStatus ?? 'PENDING'] },
		{ key: 'documents', state: DOCUMENTS[documentsStatusOf(documents)] }
	];
}

/** How many of the documents that ask the person to sign are complete. */
export function documentsProgress(documents: readonly DocumentStatus[]) {
	const required = documents.filter((status) => status !== 'NOT_REQUIRED');
	return {
		done: required.filter((status) => status === 'COMPLETE').length,
		total: required.length
	};
}

/** Whether a formality still needs somebody to do something. */
export const isOpen = (formality: Formality) => formality.state !== 'done';
