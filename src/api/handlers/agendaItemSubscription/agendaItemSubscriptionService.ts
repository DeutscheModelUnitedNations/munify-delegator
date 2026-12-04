import { and, eq } from 'drizzle-orm';
import { db, schema } from '#api/db/db';
import { agendaItemSubscriptionPubsub } from '#api/pubsub';
import { FOLLOW_DEFAULTS } from '#lib/helpers/agendaItemSubscriptions';

/**
 * The agenda items team members follow (`agendaItemSubscription`): the papers handed in there
 * reach them by mail, on Slack, in the summary and through a webhook of theirs, as they chose.
 * Who may follow which is `agendaItemSubscriptionPermissions.ts`'s; telling them is
 * `#api/handlers/notification/paperNotices.ts`'s.
 */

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

/**
 * Every agenda item of the member's conference, by committee and title, each with the member's
 * follow (or how a new one would tell). Their own committees come first.
 */
export async function followableAgendaItemsOf(member: {
	id: string;
	conferenceId: string;
	functions: readonly { committeeId: string | null; kind: string }[];
}): Promise<FollowableAgendaItem[]> {
	const [committees, subscriptions] = await Promise.all([
		db.query.committee.findMany({
			where: { conferenceId: member.conferenceId },
			columns: { id: true, abbreviation: true, name: true },
			with: { agendaItems: { columns: { id: true, title: true }, orderBy: { title: 'asc' } } },
			orderBy: { abbreviation: 'asc' }
		}),
		db.query.agendaItemSubscription.findMany({
			where: { teamMemberId: member.id },
			columns: { agendaItemId: true, email: true, slack: true, digest: true, webhookId: true }
		})
	]);
	const own = new Set(
		member.functions
			.filter((held) => held.kind === 'CHAIR' || held.kind === 'CONSULTANT')
			.flatMap((held) => (held.committeeId ? [held.committeeId] : []))
	);
	const followed = new Map(subscriptions.map((one) => [one.agendaItemId, one]));
	return committees
		.toSorted((a, b) => Number(own.has(b.id)) - Number(own.has(a.id)))
		.flatMap((committee) =>
			committee.agendaItems.map((item) => {
				const subscription = followed.get(item.id);
				return {
					id: item.id,
					title: item.title,
					committeeId: committee.id,
					committeeAbbreviation: committee.abbreviation,
					committeeName: committee.name,
					ownCommittee: own.has(committee.id),
					following: subscription !== undefined,
					email: subscription?.email ?? FOLLOW_DEFAULTS.email,
					slack: subscription?.slack ?? FOLLOW_DEFAULTS.slack,
					digest: subscription?.digest ?? FOLLOW_DEFAULTS.digest,
					webhookId: subscription?.webhookId ?? null
				};
			})
		);
}

/** The member follows the agenda item, with the defaults when they did not before. */
export async function followAgendaItem({
	teamMemberId,
	agendaItemId
}: {
	teamMemberId: string;
	agendaItemId: string;
}) {
	const [row] = await db
		.insert(schema.agendaItemSubscription)
		.values({ teamMemberId, agendaItemId, ...FOLLOW_DEFAULTS })
		.onConflictDoNothing()
		.returning({ id: schema.agendaItemSubscription.id });
	if (row) agendaItemSubscriptionPubsub.created();
}

const ofMember = ({ teamMemberId, agendaItemId }: { teamMemberId: string; agendaItemId: string }) =>
	and(
		eq(schema.agendaItemSubscription.teamMemberId, teamMemberId),
		eq(schema.agendaItemSubscription.agendaItemId, agendaItemId)
	);

/** The member no longer follows the agenda item. */
export async function unfollowAgendaItem(key: { teamMemberId: string; agendaItemId: string }) {
	const removed = await db
		.delete(schema.agendaItemSubscription)
		.where(ofMember(key))
		.returning({ id: schema.agendaItemSubscription.id });
	if (removed.length > 0) agendaItemSubscriptionPubsub.removed();
}

/**
 * Changes how a followed agenda item tells; what is left out stays, `webhookId: null` removes the
 * webhook. Following it first when the member did not yet.
 */
export async function updateAgendaItemSubscription({
	teamMemberId,
	agendaItemId,
	change
}: {
	teamMemberId: string;
	agendaItemId: string;
	change: { email?: boolean; slack?: boolean; digest?: boolean; webhookId?: string | null };
}) {
	const table = schema.agendaItemSubscription;
	const [row] = await db
		.insert(table)
		.values({
			teamMemberId,
			agendaItemId,
			email: change.email ?? FOLLOW_DEFAULTS.email,
			slack: change.slack ?? FOLLOW_DEFAULTS.slack,
			digest: change.digest ?? FOLLOW_DEFAULTS.digest,
			webhookId: change.webhookId ?? null
		})
		.onConflictDoUpdate({
			target: [table.teamMemberId, table.agendaItemId],
			set: { ...change, updatedAt: new Date() }
		})
		.returning({ id: table.id });
	if (row) agendaItemSubscriptionPubsub.updated(row.id);
}
