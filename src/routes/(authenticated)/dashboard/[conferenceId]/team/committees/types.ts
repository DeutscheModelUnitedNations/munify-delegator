export interface AgendaItem {
	id: string;
	title: string;
	teaserText: string | null;
	discussionPoints: string[];
}

export interface ManagedCommittee {
	id: string;
	name: string;
	abbreviation: string;
	numOfSeatsPerDelegation: number;
	resolutionHeadline: string | null;
	/** the nation roles the committee seats */
	roles: { id: string }[];
	agendaItems: AgendaItem[];
}
