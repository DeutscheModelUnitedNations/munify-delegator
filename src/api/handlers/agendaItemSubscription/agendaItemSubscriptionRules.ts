import { FOLLOW_DEFAULTS } from '#lib/helpers/agendaItemSubscriptions';

/** The pure decisions of `agendaItemSubscriptionService.ts`. */

/** An agenda item of the conference, and whether and how the member follows it. */
export interface FollowableAgendaItem {
	id: string;
	title: string;
	committeeId: string;
	committeeAbbreviation: string;
	committeeName: string;
	/** The member holds a chair's or consultant's function in its committee. */
	ownCommittee: boolean;
	following: boolean;
	email: boolean;
	slack: boolean;
	digest: boolean;
	webhookId: string | null;
}

interface Subscription {
	agendaItemId: string;
	email: boolean;
	slack: boolean;
	digest: boolean;
	webhookId: string | null;
}

/** The committees in which the member holds a chair's or consultant's function. */
const ownCommitteesOf = (functions: readonly { committeeId: string | null; kind: string }[]) =>
	new Set(
		functions
			.filter((held) => held.kind === 'CHAIR' || held.kind === 'CONSULTANT')
			.flatMap((held) => (held.committeeId ? [held.committeeId] : []))
	);

/** How the member follows an agenda item, or how a new follow would tell. */
const followOf = (subscription: Subscription | undefined) => ({
	following: subscription !== undefined,
	email: subscription?.email ?? FOLLOW_DEFAULTS.email,
	slack: subscription?.slack ?? FOLLOW_DEFAULTS.slack,
	digest: subscription?.digest ?? FOLLOW_DEFAULTS.digest,
	webhookId: subscription?.webhookId ?? null
});

/**
 * Every agenda item of the committees (given in order), each with the member's follow; the
 * committees of the member's own functions come first.
 */
export function followableItemsOf({
	committees,
	functions,
	subscriptions
}: {
	committees: readonly {
		id: string;
		abbreviation: string;
		name: string;
		agendaItems: readonly { id: string; title: string }[];
	}[];
	functions: readonly { committeeId: string | null; kind: string }[];
	subscriptions: readonly Subscription[];
}): FollowableAgendaItem[] {
	const own = ownCommitteesOf(functions);
	const followed = new Map(subscriptions.map((one) => [one.agendaItemId, one]));
	return committees
		.toSorted((a, b) => Number(own.has(b.id)) - Number(own.has(a.id)))
		.flatMap((committee) =>
			committee.agendaItems.map((item) => ({
				id: item.id,
				title: item.title,
				committeeId: committee.id,
				committeeAbbreviation: committee.abbreviation,
				committeeName: committee.name,
				ownCommittee: own.has(committee.id),
				...followOf(followed.get(item.id))
			}))
		);
}

/** A change to a follow, as the row a new follow starts with: the defaults where it says nothing. */
export const newFollowOf = (change: {
	email?: boolean;
	slack?: boolean;
	digest?: boolean;
	webhookId?: string | null;
}) => ({
	email: change.email ?? FOLLOW_DEFAULTS.email,
	slack: change.slack ?? FOLLOW_DEFAULTS.slack,
	digest: change.digest ?? FOLLOW_DEFAULTS.digest,
	webhookId: change.webhookId ?? null
});
