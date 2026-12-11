import type { ChatInbox } from '#lib/helpers/chat';

const ORDER: ChatInbox[] = ['CHAIR', 'CONSULTANT', 'PARTICIPANT_CARE'];

/**
 * The team inboxes an author can ask about writing a second paper: the chairs and consultants of
 * the committee the paper is about (non-state actors reach every committee's, so the others are
 * left out; a paper without an agenda item has none) and participant care, in that order. Of
 * `inboxes`, the ones the caller may write to (`chatInboxes`).
 */
export function paperQuestionInboxes<I extends { inbox: ChatInbox; committeeId?: string | null }>({
	inboxes,
	committeeId
}: {
	inboxes: readonly I[];
	/** The committee of the paper's agenda item; null for a paper without one. */
	committeeId: string | null;
}): I[] {
	return inboxes
		.filter((option) =>
			option.inbox === 'PARTICIPANT_CARE'
				? true
				: (option.inbox === 'CHAIR' || option.inbox === 'CONSULTANT') &&
					committeeId !== null &&
					option.committeeId === committeeId
		)
		.toSorted((a, b) => ORDER.indexOf(a.inbox) - ORDER.indexOf(b.inbox));
}
