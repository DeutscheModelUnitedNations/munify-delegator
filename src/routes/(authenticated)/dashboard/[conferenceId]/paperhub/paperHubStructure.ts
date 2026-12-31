import { LIST_LIMITS } from '#lib/api/listLimits';
import { client } from '#lib/api/rumbleClient/client';

/**
 * The paper hub's views load in two steps: first the conference's committees and their agenda
 * items, small and mostly cached already by the committee and seat pages, then the papers, a large
 * tree. The first step draws every committee and topic, the second fills in their papers; until it
 * is there, the topics show placeholders where their papers go.
 */

/** The committees and their agenda items, in the order the team created them. Live. */
export function fetchPaperHubCommittees(conferenceId: string) {
	return client.subscribe.committees({
		__args: { where: { conferenceId: { eq: conferenceId } }, orderBy: { createdAt: 'asc' } },
		name: true,
		abbreviation: true,
		agendaItems: {
			__args: { orderBy: { createdAt: 'asc' }, limit: LIST_LIMITS.agendaItems },
			title: true
		}
	});
}

/** A committee's papers, by agenda item, as the grouped paper queries answer them. */
interface LoadedCommitteeGroup {
	agendaItems: readonly { agendaItem: { id: string }; papers: readonly unknown[] }[];
}

type PaperOf<G extends LoadedCommitteeGroup> = G['agendaItems'][number]['papers'][number];

interface TopicPapers<A, P> {
	agendaItem: A;
	/** Undefined while the papers load; empty once loaded for a topic nobody wrote on. */
	papers: P[] | undefined;
}

interface CommitteePapers<C, A, P> {
	committee: C;
	agendaItems: TopicPapers<A, P>[];
	/** All papers of the committee; undefined while they load. */
	papers: P[] | undefined;
}

/**
 * Every committee and agenda item of `committees`, each with its papers from `grouped` - none for
 * a topic without papers - or `undefined` while `grouped` is not loaded yet. Papers on an agenda
 * item `committees` does not know (created since) are left out until the structure catches up.
 */
export function committeesWithPapers<
	C extends { id: string; agendaItems: readonly { id: string }[] },
	G extends LoadedCommitteeGroup
>({
	committees,
	grouped
}: {
	committees: readonly C[];
	grouped: readonly G[] | undefined;
}): CommitteePapers<C, C['agendaItems'][number], PaperOf<G>>[] {
	const byAgendaItem = grouped
		? new Map<string, readonly PaperOf<G>[]>(
				grouped.flatMap((group) =>
					group.agendaItems.map(({ agendaItem, papers }) => [agendaItem.id, papers] as const)
				)
			)
		: undefined;

	return committees.map((committee) => {
		const agendaItems = committee.agendaItems.map((agendaItem) => ({
			agendaItem,
			papers: byAgendaItem ? [...(byAgendaItem.get(agendaItem.id) ?? [])] : undefined
		}));
		return {
			committee,
			agendaItems,
			papers: byAgendaItem ? agendaItems.flatMap((topic) => topic.papers ?? []) : undefined
		};
	});
}
