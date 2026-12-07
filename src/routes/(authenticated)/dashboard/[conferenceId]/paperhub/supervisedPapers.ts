import { splitRole } from '#lib/helpers/conferenceRole';
import { paperEntityName, type PaperDelegationRole } from './paperDisplay';

/** The delegation fields a paper is grouped and labelled by. */
interface GroupablePaper {
	delegation: {
		id: string;
		assignedRole: PaperDelegationRole | null;
	};
}

export interface DelegationPaperGroup<P> {
	delegationId: string;
	delegationName: string;
	alpha2Code?: string;
	nsa?: boolean;
	icon?: string | null;
	/** Undefined while the papers load. */
	papers: P[] | undefined;
}

type Delegation = GroupablePaper['delegation'];

const emptyGroup = <P>(
	delegation: Delegation,
	papers: P[] | undefined
): DelegationPaperGroup<P> => {
	const { nation, nonStateActor: nsa } = splitRole(delegation.assignedRole);
	return {
		delegationId: delegation.id,
		delegationName: paperEntityName(delegation) ?? 'Unknown',
		alpha2Code: nation?.alpha2Code,
		nsa: !!nsa,
		icon: nsa?.icon,
		papers
	};
};

/**
 * The papers grouped by their delegation, groups sorted by the delegation's name. Each of
 * `delegations` (the supervised ones, known before their papers) gets a group even without papers;
 * while `papers` is undefined (loading) theirs are the only groups, without papers either.
 */
export function groupPapersByDelegation<P extends GroupablePaper>({
	papers,
	delegations = []
}: {
	papers: P[] | undefined;
	delegations?: readonly Delegation[];
}): DelegationPaperGroup<P>[] {
	const groups = new Map<string, DelegationPaperGroup<P>>(
		delegations.map((delegation) => [delegation.id, emptyGroup<P>(delegation, papers && [])])
	);

	for (const paper of papers ?? []) {
		const group = groups.get(paper.delegation.id) ?? emptyGroup<P>(paper.delegation, []);
		groups.set(paper.delegation.id, group);
		group.papers?.push(paper);
	}

	return [...groups.values()].sort((a, b) => a.delegationName.localeCompare(b.delegationName));
}
