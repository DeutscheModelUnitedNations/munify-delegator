import { eq, inArray } from 'drizzle-orm';
import { db, schema } from '#api/db/db';
import type { PreferenceChannel, StoredPreference } from '#lib/helpers/teamNotifications';
import {
	DEFAULT_NOTIFICATION_SCHEDULE,
	type NotificationScheduleSettings
} from '#lib/helpers/notificationSchedule';

/**
 * Reading the notification tables. They have no relations on purpose: rumble exposes every table
 * a relation names, and neither the choices nor the workspaces (with their bot tokens) belong in
 * the GraphQL schema. So the mails, the Slack messages and the settings read them here.
 */

/** The stored choices of some team members, per member; `channel` narrows them to one. */
export async function preferencesOfMembers({
	teamMemberIds,
	channel
}: {
	teamMemberIds: readonly string[];
	channel?: PreferenceChannel;
}): Promise<Map<string, StoredPreference[]>> {
	const byMember = new Map<string, StoredPreference[]>();
	if (teamMemberIds.length === 0) return byMember;
	const rows = await db.query.notificationPreference.findMany({
		where: { teamMemberId: { in: [...teamMemberIds] }, ...(channel ? { channel } : {}) },
		columns: { teamMemberId: true, topic: true, teamFunctionId: true, channel: true, enabled: true }
	});
	for (const { teamMemberId, ...preference } of rows) {
		byMember.set(teamMemberId, [...(byMember.get(teamMemberId) ?? []), preference]);
	}
	return byMember;
}

/** A member's schedule, the defaults where they stored none, and when their last summary was due. */
export interface StoredSchedule extends NotificationScheduleSettings {
	lastDigestAt: Date | null;
}

/** The schedules of some users (`notificationSchedule`), each with the defaults for what they never set. */
export async function schedulesOfUsers(
	userIds: readonly string[]
): Promise<Map<string, StoredSchedule>> {
	const rows =
		userIds.length === 0
			? []
			: await db.query.notificationSchedule.findMany({
					where: { userId: { in: [...new Set(userIds)] } },
					columns: { createdAt: false, updatedAt: false }
				});
	const stored = new Map(rows.map(({ userId, ...schedule }) => [userId, schedule]));
	return new Map(userIds.map((userId) => [userId, withScheduleDefaults(stored.get(userId))]));
}

/** A stored schedule, or the defaults where there is none. */
export const withScheduleDefaults = (stored: StoredSchedule | undefined): StoredSchedule =>
	stored ?? { ...DEFAULT_NOTIFICATION_SCHEDULE, lastDigestAt: null };

/** One user's schedule (`schedulesOfUsers`). */
export async function scheduleOfUser(userId: string): Promise<StoredSchedule> {
	return withScheduleDefaults((await schedulesOfUsers([userId])).get(userId));
}

/** The workspace each of the conferences picked; a conference without one is not in the map. */
export async function workspacesOfConferences(conferenceIds: readonly string[]) {
	if (conferenceIds.length === 0) return new Map<string, StoredWorkspace>();
	const rows = await db
		.select({
			conferenceId: schema.conferenceSlackWorkspace.conferenceId,
			id: schema.slackWorkspace.id,
			name: schema.slackWorkspace.name,
			slackTeamName: schema.slackWorkspace.slackTeamName,
			botTokenCiphertext: schema.slackWorkspace.botTokenCiphertext
		})
		.from(schema.conferenceSlackWorkspace)
		.innerJoin(
			schema.slackWorkspace,
			eq(schema.slackWorkspace.id, schema.conferenceSlackWorkspace.slackWorkspaceId)
		)
		.where(inArray(schema.conferenceSlackWorkspace.conferenceId, [...conferenceIds]));
	return new Map(rows.map(({ conferenceId, ...workspace }) => [conferenceId, workspace]));
}

/** A workspace with its (encrypted) token: never answered to a client as it is. */
interface StoredWorkspace {
	id: string;
	name: string;
	slackTeamName: string;
	botTokenCiphertext: string;
}

/** The workspace a conference picked, or undefined while it has none. */
export async function workspaceOfConference(conferenceId: string) {
	return (await workspacesOfConferences([conferenceId])).get(conferenceId);
}

/** How the user chose to hear of changes on the papers they reviewed; undefined for the defaults. */
export async function storedReviewedPaperChoice(userId: string) {
	return db.query.reviewedPaperSetting.findFirst({
		where: { userId },
		columns: { email: true, slack: true, digest: true, webhookId: true }
	});
}
