import { m } from '#lib/paraglide/messages';
import { documentStatusLabel } from '#lib/components/documents/labels';
import type { DocumentReview, DocumentStatus } from '#lib/documents/status';
import type { StatusOption, StatusTone } from '../ui/StateMenu.svelte';

/**
 * The words, icons and tones of a document row in the user card (`SignedDocumentRow`): its status
 * with the team's mark, and the readings of the guardians' lines.
 */

/** What a status looks like: the person's own steps stay plain, what waits on others is marked. */
export const DOCUMENT_STATUS_LOOK: Record<DocumentStatus, { icon: string; tone: StatusTone }> = {
	NOT_REQUIRED: { icon: 'minus-circle', tone: 'neutral' },
	OPEN: { icon: 'circle-dashed', tone: 'neutral' },
	IN_PROGRESS: { icon: 'pencil-simple-line', tone: 'neutral' },
	RESIGN: { icon: 'arrow-counter-clockwise', tone: 'warning' },
	AWAITING_GUARDIAN: { icon: 'users', tone: 'warning' },
	PROBLEM: { icon: 'warning', tone: 'error' },
	COMPLETE: { icon: 'check-circle', tone: 'success' }
};

/** The menu's choice: no mark (the derived status) or the team's problem mark. */
export type DocumentMark = 'NONE' | DocumentReview;

export const markOf = (review: string | null | undefined): DocumentMark =>
	review === 'PROBLEM' ? review : 'NONE';

export const reviewOfMark = (mark: DocumentMark): DocumentReview | null =>
	mark === 'NONE' ? null : mark;

/**
 * The status menu's options. Without a mark the first option is the derived status as it stands;
 * with one, the derived status is hidden behind the mark, so the first option takes it off.
 */
export function documentMarkOptions({
	status,
	review
}: {
	status: DocumentStatus;
	review: string | null | undefined;
}): StatusOption<DocumentMark>[] {
	const marked = markOf(review) !== 'NONE';
	return [
		marked
			? { value: 'NONE', label: m.documentReviewClear(), icon: 'eraser', tone: 'neutral' }
			: { value: 'NONE', label: documentStatusLabel[status](), ...DOCUMENT_STATUS_LOOK[status] },
		{ value: 'PROBLEM', label: documentStatusLabel.PROBLEM(), ...DOCUMENT_STATUS_LOOK.PROBLEM }
	];
}

export type GuardianReadingValue = 'YES' | 'NO' | 'UNCLEAR';

/** A guardian line's reading; nothing read yet is shown, never offered. */
export const guardianReadingOptions = (): StatusOption<GuardianReadingValue | 'NONE'>[] => [
	{
		value: 'NONE',
		label: m.guardianReadingNone(),
		icon: 'circle-dashed',
		tone: 'neutral',
		unlisted: true
	},
	{ value: 'YES', label: m.guardianReadingYes(), icon: 'check-circle', tone: 'success' },
	{ value: 'NO', label: m.guardianReadingNo(), icon: 'x-circle', tone: 'error' },
	{ value: 'UNCLEAR', label: m.guardianReadingUnclear(), icon: 'question', tone: 'warning' }
];

export const asGuardianReading = (value: string | undefined): GuardianReadingValue | undefined =>
	value === 'YES' || value === 'NO' || value === 'UNCLEAR' ? value : undefined;

/** Why a signature was taken back, as the row says it; a reset is the person's own, said nowhere. */
export function invalidationLabel(reason: string | null | undefined): string | undefined {
	switch (reason) {
		case 'NEW_VERSION':
			return m.documentInvalidationNewVersion();
		case 'DETAILS_CHANGED':
			return m.documentInvalidationDetailsChanged();
		case 'TEAM':
			return m.documentInvalidationTeam();
		default:
			return undefined;
	}
}
