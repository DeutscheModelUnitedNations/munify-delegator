import { factKey, type ParticipationKind } from './conditions';
import type { DocumentKind } from './schema';

/**
 * Where a person stands with one document. Derived from their signature, progress and guardian
 * sheet; only what cannot be derived is a team review (`PROBLEM`, `IN_REVIEW`).
 */
export const DOCUMENT_STATUSES = [
	'NOT_REQUIRED',
	'OPEN',
	'IN_PROGRESS',
	'RESIGN',
	'AWAITING_GUARDIAN',
	'IN_REVIEW',
	'PROBLEM',
	'COMPLETE'
] as const;
export type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];

export type DocumentReview = 'PROBLEM' | 'NEEDS_HUMAN_REVIEW';

/**
 * Whether a document asks this person for a signature at all: signed, published, for their part,
 * and it shows anything for them (`conditionFacts`, see `contentFactKeys`). With the age unknown it asks when
 * it would at either age; the birthday is needed before signing anyway.
 */
export function documentApplies({
	kind,
	audience,
	conditionFacts,
	published,
	participation,
	minor
}: {
	kind: DocumentKind;
	audience: readonly ParticipationKind[];
	conditionFacts: readonly string[] | null;
	published: boolean;
	participation: ParticipationKind | undefined;
	minor: boolean | undefined;
}) {
	if (kind !== 'SIGNED' || !published || !participation || !audience.includes(participation))
		return false;
	if (!conditionFacts) return true;
	const ages = minor === undefined ? [true, false] : [minor];
	return ages.some((age) => conditionFacts.includes(factKey({ participation, minor: age })));
}

export function documentStatusOf({
	applies,
	review,
	signed,
	invalidated,
	inProgress,
	guardianOwed,
	guardianComplete
}: {
	applies: boolean;
	review: DocumentReview | undefined;
	/** A valid signature of the current or an earlier version that still counts. */
	signed: boolean;
	/**
	 * A signature that no longer counts (new version, changed details, the team); not one the person
	 * reset themselves.
	 */
	invalidated: boolean;
	/** Answers saved without signing. */
	inProgress: boolean;
	/** A minor's document that guardians sign for. */
	guardianOwed: boolean;
	/** Every printed guardian's signature on the current sheet reads yes. */
	guardianComplete: boolean;
}): DocumentStatus {
	if (!applies) return 'NOT_REQUIRED';
	if (review === 'PROBLEM') return 'PROBLEM';
	if (review === 'NEEDS_HUMAN_REVIEW') return 'IN_REVIEW';
	if (signed) return guardianOwed && !guardianComplete ? 'AWAITING_GUARDIAN' : 'COMPLETE';
	if (invalidated) return 'RESIGN';
	return inProgress ? 'IN_PROGRESS' : 'OPEN';
}

/** What weighs most when one status stands for several documents: the first that occurs. */
/** Weightiest first: the summary is the first of these a person has. */
export const DOCUMENT_SUMMARY_ORDER: readonly DocumentStatus[] = [
	'PROBLEM',
	'IN_REVIEW',
	'RESIGN',
	'IN_PROGRESS',
	'OPEN',
	'AWAITING_GUARDIAN',
	'COMPLETE'
];

/**
 * One status for all of a person's documents (badges, `team_todo`, reminders). `NOT_REQUIRED`
 * when none applies. A started document outweighs an untouched one, so a person halfway through
 * reads as in progress.
 */
export function documentsStatusOf(statuses: readonly DocumentStatus[]): DocumentStatus {
	return DOCUMENT_SUMMARY_ORDER.find((status) => statuses.includes(status)) ?? 'NOT_REQUIRED';
}

/** Whether the person still owes something themselves (not the guardians, not the team). */
export const owesSignature = (status: DocumentStatus) =>
	status === 'OPEN' || status === 'IN_PROGRESS' || status === 'RESIGN';

/**
 * The documents' summary as a three-way status, for views that show it beside the payment
 * (supervisors' tables): complete is done, a problem a problem, anything else pending.
 */
export const postalStatusOfDocuments = (status: DocumentStatus) =>
	status === 'COMPLETE' ? 'DONE' : status === 'PROBLEM' ? 'PROBLEM' : 'PENDING';

/**
 * A person's document statuses as the API answers them (text) in that three-way status;
 * `undefined` without any, while the conference published none. Unknown ones read as open.
 */
export function postalStatusOfEntries(entries: readonly { status: string }[]) {
	if (entries.length === 0) return undefined;
	const statuses = entries.map(
		({ status }) => DOCUMENT_STATUSES.find((known) => known === status) ?? 'OPEN'
	);
	return postalStatusOfDocuments(documentsStatusOf(statuses));
}
