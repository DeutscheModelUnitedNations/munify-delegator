/**
 * How many of the delegation's papers a member wrote. Matched by participant row rather than by
 * the paper's `author`: a supervisor reads every submitted paper of the delegation but only the
 * members they supervise, so `author` of another member's paper is null and fails the query.
 */
export function paperCountOf({
	papers,
	conferenceParticipantId
}: {
	papers: readonly { authorParticipantId: string }[];
	conferenceParticipantId: string;
}) {
	return papers.filter((paper) => paper.authorParticipantId === conferenceParticipantId).length;
}
