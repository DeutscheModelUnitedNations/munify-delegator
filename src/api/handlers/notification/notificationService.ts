import { eq, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema, type Transaction } from '#api/db/db';
import {
	agendaItemSubscriptionPubsub,
	conferenceSlackWorkspacePubsub,
	notificationPreferencePubsub,
	notificationSchedulePubsub,
	slackWorkspacePubsub
} from '#api/pubsub';
import { apiError, isUniqueViolationOn } from '#api/services/errors';
import { runWithLocale, localeOfUser } from '#api/services/requestLocale';
import { m } from '#lib/paraglide/messages';
import {
	hasDigest,
	hasInstantChannels,
	teamMailChannels,
	topicsOf,
	type NotificationTopic,
	type NotifiedMember,
	type PreferenceChannel
} from '#lib/helpers/teamNotifications';
import {
	summaryHasChannel,
	type NotificationScheduleSettings
} from '#lib/helpers/notificationSchedule';
import {
	preferencesOfMembers,
	withScheduleDefaults,
	workspaceOfConference,
	workspacesOfConferences
} from './notificationStore';
import { settingLines, type NotificationSetting } from './settingLines';
import { SlackApiError, sendSlackDirectMessage, slackWorkspaceOf } from './slackApi';
import { decryptSlackToken, encryptSlackToken } from './slackToken';
import { forgetSlackUsers, slackUserOf, type SlackConnection } from './slackUsers';

/**
 * The notification settings and the Slack workspaces behind them. Who may call any of it is
 * `notificationPermissions.ts`'s.
 */

export const workspaceNameSchema = z
	.string()
	.trim()
	.min(1, { error: () => m.slackWorkspaceNameMissing() })
	.max(80, { error: () => m.slackWorkspaceNameTooLong({ max: 80 }) });

/** A bot token as Slack issues them. */
export const botTokenSchema = z
	.string()
	.trim()
	.regex(/^xoxb-[A-Za-z0-9-]+$/, { error: () => m.slackBotTokenMalformed() });

/** A conference's part of somebody's settings. */
export interface ConferenceNotificationSettings {
	/** The caller's membership of the team. */
	id: string;
	conferenceId: string;
	conferenceTitle: string;
	/** The caller's team role there. */
	teamRole: string;
	/** The workspace the conference picked; null while it has none, and Slack tells nobody. */
	workspaceName: string | null;
	settings: NotificationSetting[];
}

/**
 * The settings of `userId`: per conference they are on the team of and that is not over, a line
 * per topic they can be told about, with their choice or the default.
 */
export async function notificationSettingsOf(
	userId: string
): Promise<ConferenceNotificationSettings[]> {
	const members = await db.query.teamMember.findMany({
		where: { userId, conference: { state: { ne: 'POST' } } },
		columns: { id: true, userId: true, role: true, conferenceId: true },
		with: {
			user: { columns: { messageNotificationEmails: true } },
			conference: { columns: { title: true, startConference: true } },
			functions: {
				columns: { id: true, committeeId: true, roleId: true, kind: true },
				with: {
					committee: { columns: { abbreviation: true, name: true } },
					role: { columns: { name: true } }
				}
			}
		}
	});
	const [workspaceOf, preferences] = await Promise.all([
		workspacesOfConferences(members.map((member) => member.conferenceId)),
		preferencesOfMembers({ teamMemberIds: members.map((member) => member.id) })
	]);

	return members
		.toSorted(
			(a, b) => a.conference.startConference.getTime() - b.conference.startConference.getTime()
		)
		.map((member) => ({
			id: member.id,
			conferenceId: member.conferenceId,
			conferenceTitle: member.conference.title,
			teamRole: member.role,
			workspaceName: workspaceOf.get(member.conferenceId)?.name ?? null,
			settings: settingLines({
				member,
				preferences: preferences.get(member.id) ?? [],
				mailByDefault: member.user.messageNotificationEmails
			})
		}));
}

/** Serializes changes of a member's choices: the mails to the team must keep a channel. */
async function lockPreferencesOf({ tx, memberId }: { tx: Transaction; memberId: string }) {
	await tx.execute(
		sql`select pg_advisory_xact_lock(hashtextextended(${`notification-preference:${memberId}`}, 0))`
	);
}

/**
 * Stores a member's choice for one of their topics. INVALID_INPUT for a topic they cannot be
 * told about (an inbox they do not answer), for the summary of the mails to the team, and for
 * switching off the last way the mails to the team reach them.
 */
export async function setNotificationPreference({
	member,
	topic,
	teamFunctionId,
	channel,
	enabled
}: {
	member: NotifiedMember & { id: string };
	topic: NotificationTopic;
	teamFunctionId: string | null;
	channel: PreferenceChannel;
	enabled: boolean;
}) {
	const theirs = topicsOf(member).some(
		(key) => key.topic === topic && key.teamFunctionId === teamFunctionId
	);
	if (!theirs) throw apiError({ code: 'INVALID_INPUT', message: m.notificationTopicNotYours() });
	if (channel === 'DIGEST' && !hasDigest(topic)) {
		throw apiError({ code: 'INVALID_INPUT', message: m.notificationTopicNoDigest() });
	}
	if (channel !== 'DIGEST' && !hasInstantChannels(topic)) {
		throw apiError({ code: 'INVALID_INPUT', message: m.notificationTopicOnlyDigest() });
	}
	const table = schema.notificationPreference;
	// under a lock per member, so two requests switching off one channel each cannot leave the
	// mails to the team without any
	const row = await db.transaction(async (tx) => {
		await lockPreferencesOf({ tx, memberId: member.id });
		if (topic === 'TEAM_MAILS' && !enabled) {
			const stored = await tx.query.notificationPreference.findMany({
				where: { teamMemberId: member.id, topic: 'TEAM_MAILS' },
				columns: { topic: true, teamFunctionId: true, channel: true, enabled: true }
			});
			const current = teamMailChannels(stored);
			const other = channel === 'EMAIL' ? current.slack : current.email;
			if (!other) {
				throw apiError({ code: 'INVALID_INPUT', message: m.notificationTeamMailsNeedChannel() });
			}
		}
		const [written] = await tx
			.insert(table)
			.values({ teamMemberId: member.id, topic, teamFunctionId, channel, enabled })
			.onConflictDoUpdate({
				target: [table.teamMemberId, table.topic, table.teamFunctionId, table.channel],
				set: { enabled, updatedAt: new Date() }
			})
			.returning({ id: table.id });
		return written;
	});
	// the settings are a list of their own (`myNotificationSettings`), which listens for any change
	if (row) notificationPreferencePubsub.updated();
}

/**
 * The choices switching every topic of a member on or off: mail, Slack and the summary alike.
 * The mails to the team keep coming by mail when everything is switched off.
 */
function allPreferences({
	member,
	enabled
}: {
	member: NotifiedMember & { id: string };
	enabled: boolean;
}) {
	return topicsOf(member).flatMap(({ topic, teamFunctionId }) => {
		const channels: PreferenceChannel[] = [
			...(hasInstantChannels(topic) ? (['EMAIL', 'SLACK'] as const) : []),
			...(hasDigest(topic) ? (['DIGEST'] as const) : [])
		];
		return channels.map((channel) => ({
			teamMemberId: member.id,
			topic,
			teamFunctionId,
			channel,
			enabled: topic === 'TEAM_MAILS' && channel === 'EMAIL' ? true : enabled
		}));
	});
}

/**
 * Switches every topic of the members on or off (`allPreferences`), and how the agenda items they
 * follow tell them: mail, Slack and the summary. They keep following them, with their webhooks.
 */
export async function setAllNotificationPreferences({
	members,
	enabled
}: {
	members: readonly (NotifiedMember & { id: string })[];
	enabled: boolean;
}) {
	const memberIds = members.map((member) => member.id).toSorted();
	if (memberIds.length === 0) return;
	const values = members.flatMap((member) => allPreferences({ member, enabled }));
	const table = schema.notificationPreference;
	const follows = schema.agendaItemSubscription;
	const changedFollows = await db.transaction(async (tx) => {
		// the same lock per member as a single switch, taken in one order so two calls cannot deadlock
		for (const memberId of memberIds) {
			await lockPreferencesOf({ tx, memberId });
		}
		// every member has a topic (`TEAM_MAILS`), so there is something to write
		await tx
			.insert(table)
			.values(values)
			.onConflictDoUpdate({
				target: [table.teamMemberId, table.topic, table.teamFunctionId, table.channel],
				set: { enabled: sql`excluded.enabled`, updatedAt: new Date() }
			});
		return tx
			.update(follows)
			.set({ email: enabled, slack: enabled, digest: enabled, updatedAt: new Date() })
			.where(inArray(follows.teamMemberId, memberIds))
			.returning({ id: follows.id });
	});
	notificationPreferencePubsub.updated();
	if (changedFollows.length > 0) {
		agendaItemSubscriptionPubsub.updated(changedFollows.map((row) => row.id));
	}
}

/** A change of the schedule: what it names is written, what it leaves out stays. */
export type NotificationScheduleChange = {
	[K in keyof NotificationScheduleSettings]?: NotificationScheduleSettings[K] | null;
};

/**
 * Writes the change of a user's schedule. `digestIntervalDays: null` switches the summary off;
 * a null elsewhere keeps what is stored. INVALID_INPUT when the summary would reach them nowhere.
 */
export async function updateNotificationSchedule({
	userId,
	change
}: {
	userId: string;
	change: NotificationScheduleChange;
}) {
	const keep = <T>(value: T | null | undefined, stored: T) => value ?? stored;
	await db.transaction(async (tx) => {
		await tx.execute(
			sql`select pg_advisory_xact_lock(hashtextextended(${`notification-schedule:${userId}`}, 0))`
		);
		// through the transaction's own connection: a second one from the pool could wait forever
		const stored = withScheduleDefaults(
			await tx.query.notificationSchedule.findFirst({
				where: { userId },
				columns: { createdAt: false, updatedAt: false, userId: false }
			})
		);
		const next: NotificationScheduleSettings = {
			delayMinutes: keep(change.delayMinutes, stored.delayMinutes),
			cooldownMinutes: keep(change.cooldownMinutes, stored.cooldownMinutes),
			digestIntervalDays:
				change.digestIntervalDays === undefined
					? stored.digestIntervalDays
					: change.digestIntervalDays,
			digestHour: keep(change.digestHour, stored.digestHour),
			digestEmail: keep(change.digestEmail, stored.digestEmail),
			digestSlack: keep(change.digestSlack, stored.digestSlack)
		};
		if (!summaryHasChannel(next)) {
			throw apiError({ code: 'INVALID_INPUT', message: m.notificationScheduleNeedsChannel() });
		}
		const table = schema.notificationSchedule;
		// only the settings: when the last summary was due stays
		await tx
			.insert(table)
			.values({ userId, ...next })
			.onConflictDoUpdate({ target: table.userId, set: { ...next, updatedAt: new Date() } });
	});
	// the settings page listens for any change (`myNotificationSchedule`), like the preferences
	notificationSchedulePubsub.updated();
}

/** The workspaces there are, without their tokens, each with how many conferences picked it. */
export async function listSlackWorkspaces() {
	const [workspaces, links] = await Promise.all([
		db.query.slackWorkspace.findMany({
			columns: { id: true, name: true, slackTeamName: true },
			orderBy: { name: 'asc' }
		}),
		db.query.conferenceSlackWorkspace.findMany({ columns: { slackWorkspaceId: true } })
	]);
	return workspaces.map((workspace) => ({
		...workspace,
		conferenceCount: links.filter((link) => link.slackWorkspaceId === workspace.id).length
	}));
}

/** What Slack says the token is; INVALID_INPUT for one it does not know. */
async function checkedToken(botToken: string) {
	try {
		return await slackWorkspaceOf(botToken);
	} catch (error) {
		if (error instanceof SlackApiError) {
			throw apiError({
				code: 'INVALID_INPUT',
				message: m.slackBotTokenRefused({ reason: error.code })
			});
		}
		throw error;
	}
}

const alreadyAdded = (error: unknown) => isUniqueViolationOn({ error, column: 'slack_team_id' });

/** Adds a workspace by its bot's token, once Slack vouched for it; CONFLICT for one already there. */
export async function createSlackWorkspace({ name, botToken }: { name: string; botToken: string }) {
	const { teamId, teamName } = await checkedToken(botToken);
	try {
		const [row] = await db
			.insert(schema.slackWorkspace)
			.values({
				name,
				slackTeamId: teamId,
				slackTeamName: teamName,
				botTokenCiphertext: await encryptSlackToken(botToken)
			})
			.returning({ id: schema.slackWorkspace.id });
		if (!row) throw new Error('createSlackWorkspace: the insert returned no row');
		slackWorkspacePubsub.created();
		return row.id;
	} catch (error) {
		if (alreadyAdded(error)) {
			throw apiError({ code: 'CONFLICT', message: m.slackWorkspaceAlreadyAdded() });
		}
		throw error;
	}
}

/**
 * What replacing a workspace's token writes, once Slack vouched for it. INVALID_INPUT for the
 * token of another workspace: the conferences that picked this one keep writing where they did.
 */
async function replacedToken({ botToken, slackTeamId }: { botToken: string; slackTeamId: string }) {
	const { teamId, teamName } = await checkedToken(botToken);
	if (teamId !== slackTeamId) {
		throw apiError({ code: 'INVALID_INPUT', message: m.slackBotTokenOtherWorkspace() });
	}
	return { slackTeamName: teamName, botTokenCiphertext: await encryptSlackToken(botToken) };
}

/** Renames a workspace or replaces its token; what is left out stays. */
export async function updateSlackWorkspace({
	id,
	name,
	botToken
}: {
	id: string;
	name?: string;
	botToken?: string;
}) {
	const workspace = await db.query.slackWorkspace.findFirst({
		where: { id },
		columns: { id: true, slackTeamId: true }
	});
	if (!workspace) throw apiError({ code: 'NOT_FOUND', message: m.slackWorkspaceNotFound() });
	if (name === undefined && botToken === undefined) return;
	const token = botToken ? await replacedToken({ botToken, ...workspace }) : {};
	await db
		.update(schema.slackWorkspace)
		.set({ name, ...token })
		.where(eq(schema.slackWorkspace.id, id));
	// a new token may see people the old one did not
	if (botToken) await forgetSlackUsers(id);
	slackWorkspacePubsub.updated();
}

/** Removes a workspace; the conferences that picked it have none afterwards. */
export async function deleteSlackWorkspace(id: string) {
	const removed = await db
		.delete(schema.slackWorkspace)
		.where(eq(schema.slackWorkspace.id, id))
		.returning({ id: schema.slackWorkspace.id });
	if (removed.length === 0) {
		throw apiError({ code: 'NOT_FOUND', message: m.slackWorkspaceNotFound() });
	}
	slackWorkspacePubsub.removed();
	conferenceSlackWorkspacePubsub.removed();
}

/** The workspace a conference picked, without its token; null while it has none. */
export async function slackWorkspaceOfConference(conferenceId: string) {
	const workspace = await workspaceOfConference(conferenceId);
	return workspace
		? { id: workspace.id, name: workspace.name, slackTeamName: workspace.slackTeamName }
		: null;
}

/** Picks the workspace a conference's team is told in, or none. NOT_FOUND for an unknown one. */
export async function setConferenceSlackWorkspace({
	conferenceId,
	slackWorkspaceId
}: {
	conferenceId: string;
	slackWorkspaceId: string | null;
}) {
	const table = schema.conferenceSlackWorkspace;
	if (slackWorkspaceId === null) {
		await db.delete(table).where(eq(table.conferenceId, conferenceId));
		conferenceSlackWorkspacePubsub.removed();
		return;
	}
	const workspace = await db.query.slackWorkspace.findFirst({
		where: { id: slackWorkspaceId },
		columns: { id: true }
	});
	if (!workspace) throw apiError({ code: 'NOT_FOUND', message: m.slackWorkspaceNotFound() });
	await db
		.insert(table)
		.values({ conferenceId, slackWorkspaceId })
		.onConflictDoUpdate({
			target: table.conferenceId,
			set: { slackWorkspaceId, updatedAt: new Date() }
		});
	conferenceSlackWorkspacePubsub.updated();
}

/**
 * How the user is known in the workspace their conference picked: found by their account's
 * address or not. Null while the conference has no workspace.
 */
export async function slackConnectionOf({
	conferenceId,
	userId
}: {
	conferenceId: string;
	userId: string;
}): Promise<SlackConnection | null> {
	const [workspace, user] = await Promise.all([
		workspaceOfConference(conferenceId),
		db.query.user.findFirst({ where: { id: userId }, columns: { id: true, email: true } })
	]);
	if (!workspace || !user) return null;
	return (await slackUserOf({ workspace, user })).connection;
}

/**
 * Sends the user a direct message in their conference's workspace, so they see where the
 * notifications arrive. Answers how it went; CONFLICT while the conference has no workspace.
 */
export async function sendSlackTestMessage({
	conferenceId,
	userId
}: {
	conferenceId: string;
	userId: string;
}): Promise<SlackConnection> {
	const [workspace, conference, user] = await Promise.all([
		workspaceOfConference(conferenceId),
		db.query.conference.findFirst({ where: { id: conferenceId }, columns: { title: true } }),
		db.query.user.findFirst({
			where: { id: userId },
			columns: { id: true, email: true, locale: true }
		})
	]);
	if (!workspace || !conference || !user) {
		throw apiError({ code: 'CONFLICT', message: m.slackNoWorkspace() });
	}
	return sendSlackTo({
		workspace,
		user,
		text: () => m.slackTestMessage({ conference: conference.title })
	});
}

/**
 * Sends `user` a direct message in `workspace`, `text` asked for in their language, and answers
 * how it went: `NOT_FOUND` when their address is nobody's there, `UNAVAILABLE` when Slack refused.
 */
export async function sendSlackTo({
	workspace,
	user,
	text
}: {
	workspace: NonNullable<Awaited<ReturnType<typeof workspaceOfConference>>>;
	user: { id: string; email: string; locale: string | null };
	text: () => string;
}): Promise<SlackConnection> {
	const { connection, slackUserId } = await slackUserOf({ workspace, user });
	if (!slackUserId) return connection;
	try {
		await sendSlackDirectMessage({
			token: await decryptSlackToken(workspace.botTokenCiphertext),
			slackUserId,
			text: runWithLocale({ locale: localeOfUser(user.locale), fn: text })
		});
	} catch (error) {
		if (error instanceof SlackApiError) return 'UNAVAILABLE';
		throw error;
	}
	return 'CONNECTED';
}
