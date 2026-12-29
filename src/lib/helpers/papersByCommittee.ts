type Identified = { id: string };
type PlacedPaper = { agendaItem: (Identified & { committee: Identified | null }) | null };

type AgendaItemOf<P extends PlacedPaper> = NonNullable<P['agendaItem']>;
type CommitteeOf<P extends PlacedPaper> = NonNullable<AgendaItemOf<P>['committee']>;

export type AgendaItemGroup<P extends PlacedPaper> = { agendaItem: AgendaItemOf<P>; papers: P[] };
export type CommitteeGroup<P extends PlacedPaper> = {
	committee: CommitteeOf<P>;
	agendaItems: AgendaItemGroup<P>[];
};

/**
 * Groups papers by committee, then by agenda item, in the order they come. Papers without an
 * agenda item are skipped: those are introduction papers, which have their own query.
 */
export function groupPapersByCommittee<P extends PlacedPaper>(
	papers: readonly P[]
): CommitteeGroup<P>[] {
	const groups = new Map<
		string,
		{ committee: CommitteeOf<P>; items: Map<string, AgendaItemGroup<P>> }
	>();

	for (const paper of papers) {
		const agendaItem: AgendaItemOf<P> | null = paper.agendaItem;
		const committee: CommitteeOf<P> | null | undefined = agendaItem?.committee;
		if (!agendaItem || !committee) continue;

		const group = groups.get(committee.id) ?? { committee, items: new Map() };
		groups.set(committee.id, group);
		const item = group.items.get(agendaItem.id) ?? { agendaItem, papers: [] };
		group.items.set(agendaItem.id, item);
		item.papers.push(paper);
	}

	return [...groups.values()].map(({ committee, items }) => ({
		committee,
		agendaItems: [...items.values()]
	}));
}
