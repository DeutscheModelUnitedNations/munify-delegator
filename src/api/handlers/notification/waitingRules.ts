import { waitedLongEnough } from '#lib/helpers/notificationSchedule';

/**
 * What of the unread messages a member is to hear of on Slack now: the oldest unread message of
 * each inbox, and of each group of theirs, that waited their delay. Whether they answer the inbox
 * and want it is `slackNotifications.ts`'s to decide after.
 */
export function waitingFor<
	I extends { writtenAt: Date },
	G extends { writtenAt: Date; teamMemberId: string }
>({
	member,
	inboxes,
	groups,
	now
}: {
	member: { id: string; schedule: { delayMinutes: number } };
	inboxes: readonly I[];
	groups: readonly G[];
	now: Date;
}) {
	const due = (one: { writtenAt: Date }) =>
		waitedLongEnough({ since: one.writtenAt, now, delayMinutes: member.schedule.delayMinutes });
	return {
		inboxes: inboxes.filter(due),
		groups: groups.filter((group) => group.teamMemberId === member.id && due(group))
	};
}
