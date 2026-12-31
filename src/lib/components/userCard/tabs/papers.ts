import { LIST_LIMITS } from '#lib/api/listLimits';
import { client } from '#lib/api/rumbleClient/client';

/** The person's papers. Drafts are the author's own business; the card only shows submitted work. */
export function submittedPapersOf({
	userId,
	conferenceId
}: {
	userId: string;
	conferenceId: string;
}) {
	return {
		conference: { id: { eq: conferenceId } },
		author: { id: { eq: userId } },
		NOT: { status: { eq: 'DRAFT' } }
	} as const;
}

export function fetchPapers(person: { userId: string; conferenceId: string }) {
	return client.subscribe.papers({
		__args: { where: submittedPapersOf(person), limit: LIST_LIMITS.papersOfDelegation },
		id: true,
		type: true,
		status: true,
		firstSubmittedAt: true,
		agendaItem: { id: true, title: true, committee: { id: true, abbreviation: true } },
		versions: {
			__args: { limit: LIST_LIMITS.paperVersions },
			id: true,
			reviews: { __args: { limit: LIST_LIMITS.versionReviews }, id: true }
		}
	});
}

const statusBadges: Partial<Record<string, string>> = {
	ACCEPTED: 'badge-success',
	CHANGES_REQUESTED: 'badge-error',
	SUBMITTED: 'badge-info',
	REVISED: 'badge-accent'
};

/** The badge color of a paper's status. */
export const paperStatusBadge = (status: string) => statusBadges[status] ?? 'badge-ghost';
