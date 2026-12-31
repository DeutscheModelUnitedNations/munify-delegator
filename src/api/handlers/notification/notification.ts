import { validated } from '#api/services/argSchemas';
import {
	queryField,
	mutationField,
	liveQueryField,
	enumType,
	objectType,
	databaseEnum
} from '#api/rumble';
import type { SlackConnection } from './slackUsers';
import {
	assertCanManageSlackWorkspaces,
	assertCanPickSlackWorkspace,
	assertOwnNotifications,
	assertOwnTeamMember,
	assertOwnTeamMembers
} from './notificationPermissions';
import {
	botTokenSchema,
	createSlackWorkspace,
	deleteSlackWorkspace,
	listSlackWorkspaces,
	notificationSettingsOf,
	sendSlackTestMessage,
	updateNotificationSchedule,
	setAllNotificationPreferences,
	setConferenceSlackWorkspace,
	setNotificationPreference,
	slackConnectionOf,
	slackWorkspaceOfConference,
	updateSlackWorkspace,
	workspaceNameSchema
} from './notificationService';
import { sendNotificationTest, type NotificationTestResult } from './notificationTest';
import { scheduleOfUser } from './notificationStore';
import { sendDigestPreview, type DigestPreviewResult } from './teamDigest';
import { notificationScheduleChangeSchema } from '#lib/helpers/notificationSchedule';
import { apiError } from '#api/services/errors';
import { m } from '#lib/paraglide/messages';
import { mayFollowAgendaItems } from '#lib/helpers/agendaItemSubscriptions';
import { assertCanChangeReviewedPaperSetting } from '#api/handlers/reviewedPaperSetting/reviewedPaperSettingPermissions';
import { updateReviewedPaperSetting } from '#api/handlers/reviewedPaperSetting/reviewedPaperSettingService';

/**
 * How the team hears of what waits for it: each member's settings per topic and channel, and the
 * Slack workspaces the direct messages go through. See `docs/architecture/team-notifications.md`.
 */

const notificationTopicEnum = databaseEnum('notificationTopic');
const notificationChannelEnum = databaseEnum('notificationChannel');

const SLACK_CONNECTIONS = ['CONNECTED', 'NOT_FOUND', 'UNAVAILABLE'] as const satisfies readonly [
	SlackConnection,
	...SlackConnection[]
];
const slackConnectionEnum = enumType('SlackConnection', {
	description:
		"How somebody is known in a Slack workspace: `CONNECTED` when their account's address is a member's there, `NOT_FOUND` when it is nobody's, `UNAVAILABLE` when Slack could not be asked.",
	values: SLACK_CONNECTIONS
});

const NOTIFICATION_TEST_RESULTS = ['SENT', 'NOT_FOUND', 'UNAVAILABLE'] as const satisfies readonly [
	NotificationTestResult,
	...NotificationTestResult[]
];
export const notificationTestResultEnum = enumType('NotificationTestResult', {
	description:
		"How a test notification went: `SENT`, `NOT_FOUND` when Slack knows nobody by the account's address, `UNAVAILABLE` when the mail service or Slack refused it.",
	values: NOTIFICATION_TEST_RESULTS
});

const DIGEST_PREVIEW_RESULTS = ['SENT', 'NOTHING', 'UNAVAILABLE'] as const satisfies readonly [
	DigestPreviewResult,
	...DigestPreviewResult[]
];
const digestPreviewResultEnum = enumType('DigestPreviewResult', {
	description:
		'How sending the summary by hand went: `SENT`, `NOTHING` when nothing waits, `UNAVAILABLE` when neither the mail service nor Slack took it.',
	values: DIGEST_PREVIEW_RESULTS
});

const NotificationSettingRef = objectType('NotificationSetting', {
	description:
		'One thing a team member can be told about, and whether mail and Slack tell them: their choice, or the default (both on).',
	fields: {
		id: 'ID',
		topic: notificationTopicEnum,
		teamFunctionId: {
			type: 'ID',
			nullable: true,
			description:
				"`COMMITTEE_INBOX`: the caller's function whose inbox this is, to pass to `setNotificationPreference`."
		},
		functionKind: {
			type: 'String',
			nullable: true,
			description: '`COMMITTEE_INBOX`: `CHAIR` or `CONSULTANT`.'
		},
		committeeAbbreviation: {
			type: 'String',
			nullable: true
		},
		committeeName: {
			type: 'String',
			nullable: true
		},
		roleName: {
			type: 'String',
			nullable: true
		},
		email: {
			type: 'Boolean',
			nullable: true,
			description:
				"Whether mail tells right away; null for a committee's papers, which are only in the summary (papers reach the caller right away through the agenda items they follow)."
		},
		slack: {
			type: 'Boolean',
			nullable: true,
			description: 'Whether Slack tells right away; null as for `email`.'
		},
		digest: {
			type: 'Boolean',
			nullable: true,
			description: 'Whether the topic is in the summary; null for `TEAM_MAILS`, which is not in it.'
		}
	}
});

const NotificationScheduleRef = objectType('NotificationSchedule', {
	description:
		"When the caller is told, in every conference they are on the team of: how long a message or a submitted paper waits first, the least time between two notifications about the same inbox, group or committee's papers, and the summary of what waits (German time). The defaults while they changed nothing.",
	fields: {
		id: {
			type: 'ID',
			description: "The caller's user id."
		},
		delayMinutes: 'Int',
		cooldownMinutes: 'Int',
		digestIntervalDays: {
			type: 'Int',
			nullable: true,
			description: 'Days between two summaries; null for none.'
		},
		digestHour: 'Int',
		digestEmail: 'Boolean',
		digestSlack: 'Boolean',
		lastDigestAt: {
			type: 'DateTime',
			nullable: true,
			description: 'When the last summary was due.'
		}
	}
});

const ConferenceNotificationSettingsRef = objectType('ConferenceNotificationSettings', {
	description: "The caller's notification settings in one conference they are on the team of.",
	fields: {
		id: {
			type: 'ID',
			description: "The caller's membership of that team."
		},
		conferenceId: 'ID',
		conferenceTitle: 'String',
		canFollowAgendaItems: {
			type: 'Boolean',
			description:
				'Whether the caller may follow agenda items there (`myFollowableAgendaItems`): they review papers.'
		},
		slackWorkspaceName: {
			type: 'String',
			nullable: true,
			description:
				'The Slack workspace the conference picked; null while it has none, and Slack tells nobody.'
		},
		settings: {
			type: [NotificationSettingRef],
			description: 'One per topic the caller can be told about there; empty when there is none.'
		}
	}
});

const SlackWorkspaceInfo = objectType('SlackWorkspaceInfo', {
	description: 'A Slack workspace the app can write into. Its bot token is never answered.',
	fields: {
		id: 'ID',
		name: { type: 'String', description: 'What the app calls it.' },
		slackTeamName: { type: 'String', description: "Slack's own name of the workspace." },
		conferenceCount: {
			type: 'Int',
			nullable: true,
			description: 'How many conferences picked it; for system admins.'
		}
	}
});

liveQueryField([
	'notificationPreference',
	'conferenceSlackWorkspace',
	'slackWorkspace',
	'teamFunction',
	'teamMember'
])('myNotificationSettings', {
	description:
		"The caller's notification settings: per conference they are on the team of and that is not over, what they can be told about by mail and Slack. Empty for somebody on no team; FORBIDDEN for an AI assistant.",
	type: [ConferenceNotificationSettingsRef],
	resolve: async ({ context: ctx }) => {
		const conferences = await notificationSettingsOf(assertOwnNotifications(ctx));
		return conferences.map(({ teamRole, workspaceName, ...conference }) => ({
			...conference,
			canFollowAgendaItems: mayFollowAgendaItems(teamRole),
			slackWorkspaceName: workspaceName
		}));
	}
});

liveQueryField(['notificationSchedule'])('myNotificationSchedule', {
	description: 'When the caller is told (`NotificationSchedule`). FORBIDDEN for an AI assistant.',
	type: NotificationScheduleRef,
	resolve: async ({ context: ctx }) => {
		const userId = assertOwnNotifications(ctx);
		return { id: userId, ...(await scheduleOfUser(userId)) };
	}
});

queryField('mySlackConnection', {
	description:
		"Whether the caller's account address is known in the Slack workspace a conference picked, which is how Slack messages find them; null while it has none. NOT_FOUND when they are not on that team.",
	type: slackConnectionEnum,
	nullable: true,
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		const member = await assertOwnTeamMember({ ctx, conferenceId: args.conferenceId });
		return slackConnectionOf({ conferenceId: args.conferenceId, userId: member.userId });
	}
});

liveQueryField(['slackWorkspace', 'conferenceSlackWorkspace'])('slackWorkspaces', {
	description:
		"The Slack workspaces there are. For system admins; with `conferenceId` for that conference's project management, who pick one (FORBIDDEN otherwise).",
	type: [SlackWorkspaceInfo],
	args: { conferenceId: { type: 'ID', nullable: true } },
	resolve: async ({ args, context: ctx }) => {
		if (args.conferenceId) {
			await assertCanPickSlackWorkspace({ ctx, conferenceId: args.conferenceId });
			const workspaces = await listSlackWorkspaces();
			return workspaces.map((workspace) => ({ ...workspace, conferenceCount: null }));
		}
		assertCanManageSlackWorkspaces(ctx);
		return listSlackWorkspaces();
	}
});

liveQueryField(['slackWorkspace', 'conferenceSlackWorkspace'])('conferenceSlackWorkspace', {
	description:
		"The Slack workspace a conference's team is told in, null while it has none. Project management only (FORBIDDEN otherwise).",
	type: SlackWorkspaceInfo,
	nullable: true,
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanPickSlackWorkspace({ ctx, conferenceId: args.conferenceId });
		const workspace = await slackWorkspaceOfConference(args.conferenceId);
		return workspace ? { ...workspace, conferenceCount: null } : null;
	}
});

mutationField('setNotificationPreference', {
	description:
		"Switches one of the caller's notifications on or off: a topic of `myNotificationSettings` in a conference, by mail or Slack, or in the summary. NOT_FOUND when they are not on that team, INVALID_INPUT for a topic that is not theirs, for `TEAM_MAILS` in the summary, and for switching off the last channel of `TEAM_MAILS`.",
	type: 'Boolean',
	args: {
		conferenceId: 'ID',
		topic: notificationTopicEnum,
		teamFunctionId: {
			type: 'ID',
			nullable: true,
			description: 'For `COMMITTEE_INBOX`: the function.'
		},
		channel: {
			type: notificationChannelEnum,
			description: '`DIGEST`: whether the topic is in the summary.'
		},
		enabled: 'Boolean'
	},
	resolve: async ({ args, context: ctx }) => {
		const member = await assertOwnTeamMember({ ctx, conferenceId: args.conferenceId });
		await setNotificationPreference({
			member,
			topic: args.topic,
			teamFunctionId: args.teamFunctionId ?? null,
			channel: args.channel,
			enabled: args.enabled
		});
		return true;
	}
});

mutationField('setAllNotificationPreferences', {
	description:
		"Switches all of the caller's notifications on or off, by mail, Slack and in the summary: those of one conference, or without `conferenceId` those of every conference `myNotificationSettings` lists. The agenda items they follow are switched alike (mail, Slack, summary); they keep following them, and their webhooks stay. Without `conferenceId`, the changes on papers they reviewed (`myReviewedPaperSetting`) are switched alike too; that choice is the same in every conference, so one conference leaves it. The mails to the team (`TEAM_MAILS`) keep coming by mail. NOT_FOUND when they are not on that conference's team.",
	type: 'Boolean',
	args: { conferenceId: { type: 'ID', nullable: true }, enabled: 'Boolean' },
	resolve: async ({ args, context: ctx }) => {
		const members = await assertOwnTeamMembers({ ctx, conferenceId: args.conferenceId ?? null });
		await setAllNotificationPreferences({ members, enabled: args.enabled });
		if (!args.conferenceId) {
			const userId = await assertCanChangeReviewedPaperSetting({ ctx });
			const { enabled } = args;
			await updateReviewedPaperSetting({
				userId,
				change: { email: enabled, slack: enabled, digest: enabled }
			});
		}
		return true;
	}
});

mutationField('updateNotificationSchedule', {
	description:
		'Changes when the caller is told (`myNotificationSchedule`); what is left out stays. `digestIntervalDays: null` switches the summary off. Only the options the settings page offers: delay 0-240 minutes, pause 0-24 hours, a summary every 1-3 days at a full hour. INVALID_INPUT for anything else, and when the summary would come neither by mail nor on Slack.',
	type: 'Boolean',
	args: {
		delayMinutes: { type: 'Int', nullable: true },
		cooldownMinutes: { type: 'Int', nullable: true },
		digestIntervalDays: { type: 'Int', nullable: true },
		digestHour: { type: 'Int', nullable: true },
		digestEmail: { type: 'Boolean', nullable: true },
		digestSlack: { type: 'Boolean', nullable: true }
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, whole: notificationScheduleChangeSchema });
		const userId = assertOwnNotifications(ctx);
		await updateNotificationSchedule({ userId, change: args });
		return true;
	}
});

mutationField('sendDigestPreview', {
	description:
		'Sends the caller their summary right now, marked as a test, on the channels they chose, whatever the schedule says; the next one still comes on time. FORBIDDEN for an AI assistant.',
	type: digestPreviewResultEnum,
	resolve: ({ context: ctx }) =>
		sendDigestPreview({ userId: assertOwnNotifications(ctx), origin: ctx.requestUrl().origin })
});

mutationField('sendSlackTestMessage', {
	description:
		"Sends the caller a direct message in the conference's Slack workspace and answers how it went. NOT_FOUND when they are not on that team, CONFLICT while the conference has no workspace.",
	type: slackConnectionEnum,
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		const member = await assertOwnTeamMember({ ctx, conferenceId: args.conferenceId });
		return sendSlackTestMessage({ conferenceId: args.conferenceId, userId: member.userId });
	}
});

mutationField('sendNotificationTest', {
	description:
		'Sends the caller a test of one of their notifications (a topic of `myNotificationSettings`) by mail or Slack, as the real one reads, marked as a test and whatever its switch says. NOT_FOUND when they are not on that team, INVALID_INPUT for a topic that is not theirs, CONFLICT for Slack while the conference has no workspace.',
	type: notificationTestResultEnum,
	args: {
		conferenceId: 'ID',
		topic: notificationTopicEnum,
		teamFunctionId: {
			type: 'ID',
			nullable: true,
			description: "For a committee's inbox or papers: the function."
		},
		channel: notificationChannelEnum
	},
	resolve: async ({ args, context: ctx }) => {
		const member = await assertOwnTeamMember({ ctx, conferenceId: args.conferenceId });
		const { channel } = args;
		if (channel === 'DIGEST') {
			throw apiError({ code: 'INVALID_INPUT', message: m.notificationTestNoDigest() });
		}
		return sendNotificationTest({
			member,
			conferenceId: args.conferenceId,
			key: { topic: args.topic, teamFunctionId: args.teamFunctionId ?? null },
			channel,
			origin: ctx.requestUrl().origin
		});
	}
});

mutationField('createSlackWorkspace', {
	description:
		"Adds a Slack workspace by its bot's token (`xoxb-…`, with the scopes `chat:write`, `users:read` and `users:read.email`), once Slack vouched for it. System admins only. INVALID_INPUT for a token Slack refuses, CONFLICT for a workspace already added.",
	type: 'ID',
	args: { name: 'String', botToken: 'String' },
	resolve: ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: { name: workspaceNameSchema, botToken: botTokenSchema }
		});
		assertCanManageSlackWorkspaces(ctx);
		return createSlackWorkspace({ name: args.name.trim(), botToken: args.botToken.trim() });
	}
});

mutationField('updateSlackWorkspace', {
	description:
		'Renames a Slack workspace or replaces its bot token; what is left out stays. System admins only. INVALID_INPUT for a token of another workspace.',
	type: 'Boolean',
	args: {
		id: 'ID',
		name: { type: 'String', nullable: true },
		botToken: { type: 'String', nullable: true }
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: { name: workspaceNameSchema.nullish(), botToken: botTokenSchema.nullish() }
		});
		assertCanManageSlackWorkspaces(ctx);
		await updateSlackWorkspace({
			id: args.id,
			name: args.name?.trim() ?? undefined,
			botToken: args.botToken?.trim() ?? undefined
		});
		return true;
	}
});

mutationField('deleteSlackWorkspace', {
	description:
		'Removes a Slack workspace; the conferences that picked it have none afterwards. System admins only.',
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		assertCanManageSlackWorkspaces(ctx);
		await deleteSlackWorkspace(args.id);
		return true;
	}
});

mutationField('setConferenceSlackWorkspace', {
	description:
		"Picks the Slack workspace a conference's team is told in, or none (`null`). Project management only (FORBIDDEN otherwise); NOT_FOUND for an unknown workspace.",
	type: 'Boolean',
	args: { conferenceId: 'ID', slackWorkspaceId: { type: 'ID', nullable: true } },
	resolve: async ({ args, context: ctx }) => {
		await assertCanPickSlackWorkspace({ ctx, conferenceId: args.conferenceId });
		await setConferenceSlackWorkspace({
			conferenceId: args.conferenceId,
			slackWorkspaceId: args.slackWorkspaceId ?? null
		});
		return true;
	}
});
