import {
	snakeCase,
	pgEnum,
	text,
	timestamp,
	boolean,
	index,
	unique,
	uniqueIndex,
	foreignKey,
	check,
	integer
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { defaultIdAndCreatedAt, defaultIdAndTimestamps, defaultTimestamps } from './helpers';
import { userRef } from './users';
import { conferenceRef } from './conference';
import { teamMember } from './team';
import { teamFunction } from './messages';
import { committeeAgendaItem } from './committees';

/**
 * How the team hears of what waits for it in the app: by mail, or as a direct message from the
 * conference's Slack workspace, right when it happens; and in the summary (`DIGEST`) that comes
 * every few days (`notificationSchedule`). Each team member decides per topic (`notificationPreference`).
 */

export const notificationChannel = pgEnum('notification_channel', ['EMAIL', 'SLACK', 'DIGEST']);

/**
 * What a team member can be told about: the inboxes they answer (participant care; a committee's
 * chairs or consultants, one per function they hold; the trusted persons together, and the chats
 * written to them alone), for participant care a chat being reported, and for a committee's chairs
 * and consultants on the paper team the papers submitted there (one per function they hold); and
 * for participant care what their own scanner delivered and could not be matched to anybody; the
 * inbox of a custom role they look after (`ROLE_INBOX`), and the groups they are in (`CHAT_GROUP`,
 * one per function that puts them there). `TEAM_MAILS` is how the mails to the whole team reach
 * them (announcements to the team, the welcome): by mail, on Slack or both, never neither.
 */
export const notificationTopic = pgEnum('notification_topic', [
	'PARTICIPANT_CARE',
	'COMMITTEE_INBOX',
	'TRUSTED_SHARED',
	'TRUSTED_PERSONAL',
	'CHAT_REPORT',
	'COMMITTEE_PAPERS',
	'SCAN_PROBLEM',
	'ROLE_INBOX',
	'CHAT_GROUP',
	'TEAM_MAILS'
]);

/**
 * A Slack workspace the app can write into, with its bot's token (encrypted, `slackToken.ts`).
 * System admins keep the list; a conference picks one (`conferenceSlackWorkspace`), so one token
 * serves every conference of an organizer.
 */
export const slackWorkspace = snakeCase.table(
	'slack_workspace',
	{
		...defaultIdAndTimestamps,
		/** What the app calls it ("MUN-SH"). */
		name: text().notNull(),
		/** Slack's id and name of the workspace, as the token answered `auth.test`. */
		slackTeamId: text().notNull(),
		slackTeamName: text().notNull(),
		botTokenCiphertext: text().notNull()
	},
	(table) => [uniqueIndex('slack_workspace_slack_team_id_key').on(table.slackTeamId)]
);

/** The workspace a conference's team is told in. Without a row the conference has no Slack. */
export const conferenceSlackWorkspace = snakeCase.table('conference_slack_workspace', {
	conferenceId: conferenceRef('cascade').primaryKey(),
	slackWorkspaceId: text()
		.notNull()
		.references(() => slackWorkspace.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
	...defaultTimestamps
});

/**
 * A team member's choice for one topic and channel. Only choices are stored: without a row the
 * default holds (`#lib/helpers/teamNotifications`). A committee's inbox and papers are the
 * member's function there, which the composite key keeps theirs.
 */
export const notificationPreference = snakeCase.table(
	'notification_preference',
	{
		...defaultIdAndTimestamps,
		teamMemberId: text()
			.notNull()
			.references(() => teamMember.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
		topic: notificationTopic().notNull(),
		/**
		 * `COMMITTEE_INBOX`, `COMMITTEE_PAPERS`, `ROLE_INBOX` and `CHAT_GROUP`: the member's function
		 * there; empty for every other topic.
		 */
		teamFunctionId: text(),
		channel: notificationChannel().notNull(),
		enabled: boolean().notNull()
	},
	(table) => [
		unique('notification_preference_key')
			.on(table.teamMemberId, table.topic, table.teamFunctionId, table.channel)
			.nullsNotDistinct(),
		foreignKey({
			name: 'notification_preference_team_function_fkey',
			columns: [table.teamFunctionId, table.teamMemberId],
			foreignColumns: [teamFunction.id, teamFunction.teamMemberId]
		})
			.onDelete('cascade')
			.onUpdate('cascade'),
		// compared as text: a value added to the enum cannot be used in the migration adding it
		check(
			'notification_preference_function_check',
			sql`(${table.topic}::text in ('COMMITTEE_INBOX', 'COMMITTEE_PAPERS', 'ROLE_INBOX', 'CHAT_GROUP')) = (${table.teamFunctionId} is not null)`
		)
	]
);

/**
 * When somebody on a team is told, the same in every conference they are on the team of: how long
 * a message or a submitted paper waits before they hear of it (`delayMinutes`, read meanwhile and
 * nobody tells them), how long after one notification about an inbox, group or committee's papers
 * the next waits at least (`cooldownMinutes`), and the summary (`digestIntervalDays`, null for
 * none, at `digestHour` German time, by mail and/or Slack). Without a row the defaults hold
 * (`#lib/helpers/notificationSchedule`); `lastDigestAt` is when the last summary was due.
 */
export const notificationSchedule = snakeCase.table(
	'notification_schedule',
	{
		userId: userRef('cascade').primaryKey(),
		delayMinutes: integer().default(15).notNull(),
		cooldownMinutes: integer().default(0).notNull(),
		digestIntervalDays: integer().default(1),
		digestHour: integer().default(8).notNull(),
		digestEmail: boolean().default(true).notNull(),
		digestSlack: boolean().default(false).notNull(),
		lastDigestAt: timestamp({ precision: 3 }),
		...defaultTimestamps
	},
	(table) => [
		check('notification_schedule_delay_check', sql`${table.delayMinutes} between 0 and 240`),
		check('notification_schedule_cooldown_check', sql`${table.cooldownMinutes} between 0 and 1440`),
		check(
			'notification_schedule_digest_interval_check',
			sql`${table.digestIntervalDays} is null or ${table.digestIntervalDays} between 1 and 3`
		),
		check('notification_schedule_digest_hour_check', sql`${table.digestHour} between 0 and 23`),
		check(
			'notification_schedule_digest_channel_check',
			sql`${table.digestEmail} or ${table.digestSlack}`
		)
	]
);

/**
 * Who a user is in a workspace, as Slack answered for their account's address. Kept so a message
 * does not cost a lookup each time, and asked again once `lookedUpEmail` is no longer their
 * address or the answer is old (`slackUsers.ts`). `slackUserId` empty: the address is unknown there.
 */
export const slackUserLookup = snakeCase.table(
	'slack_user_lookup',
	{
		...defaultIdAndTimestamps,
		slackWorkspaceId: text()
			.notNull()
			.references(() => slackWorkspace.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
		userId: userRef('cascade'),
		lookedUpEmail: text().notNull(),
		slackUserId: text(),
		checkedAt: timestamp({ precision: 3 }).notNull()
	},
	(table) => [
		uniqueIndex('slack_user_lookup_workspace_id_user_id_key').on(
			table.slackWorkspaceId,
			table.userId
		)
	]
);

/**
 * A direct message the app sent a team member, so an inbox tells them once until it is read
 * (`slackNotifications.ts`). `subjectId` is the chat message (report, paper version) that set it
 * off; no foreign key, since a log row that outlives its message only means the next one tells again.
 */
export const slackNotification = snakeCase.table(
	'slack_notification',
	{
		...defaultIdAndCreatedAt,
		teamMemberId: text()
			.notNull()
			.references(() => teamMember.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
		/**
		 * The inbox (`inboxKey` in `#lib/helpers/teamNotifications`), `report` for a report,
		 * `paper:<id>` for a submitted version of a paper, or `scan` for a scanner's delivery.
		 */
		inboxKey: text().notNull(),
		subjectId: text().notNull()
	},
	(table) => [
		index('slack_notification_team_member_id_inbox_key_idx').on(
			table.teamMemberId,
			table.inboxKey,
			table.createdAt
		)
	]
);

/**
 * How a webhook is called (`#api/handlers/notificationWebhook/`): `CLAUDE_ROUTINE` fires a Claude
 * Code routine (its fire URL and token; the app sets the headers and sends the links as `text`),
 * `GENERIC` posts JSON with the token as bearer.
 */
export const notificationWebhookKind = pgEnum('notification_webhook_kind', [
	'CLAUDE_ROUTINE',
	'GENERIC'
]);

/**
 * A webhook somebody on a team saved once and picks per agenda item they follow, so the papers
 * handed in there start something elsewhere (an AI assistant preparing a review draft). Theirs
 * alone, the same in every conference. The token is encrypted (`webhookToken.ts`) and never read
 * back. `disabledAt` is set when the target refused the token or is gone; `retryAfter` while it
 * asked to wait.
 */
export const notificationWebhook = snakeCase.table(
	'notification_webhook',
	{
		...defaultIdAndTimestamps,
		userId: userRef('cascade'),
		name: text().notNull(),
		kind: notificationWebhookKind().notNull(),
		url: text().notNull(),
		tokenCiphertext: text().notNull(),
		disabledAt: timestamp({ precision: 3 }),
		/** Why it was switched off: the HTTP status and what the target answered, shortened. */
		disabledReason: text(),
		retryAfter: timestamp({ precision: 3 }),
		lastFiredAt: timestamp({ precision: 3 }),
		/** The HTTP status of the last call; 0 when it reached nobody. */
		lastStatus: integer()
	},
	(table) => [
		uniqueIndex('notification_webhook_user_id_name_key').on(table.userId, table.name),
		check('notification_webhook_name_check', sql`length(${table.name}) between 1 and 80`)
	]
);

/**
 * How papers reach somebody: right away by mail and on Slack, in the summary, and through one of
 * their own webhooks (checked where it is set), or none. Fresh builders for each table using them.
 */
const paperChannelColumns = () => ({
	email: boolean().default(true).notNull(),
	slack: boolean().default(false).notNull(),
	digest: boolean().default(true).notNull(),
	webhookId: text().references(() => notificationWebhook.id, {
		onDelete: 'set null',
		onUpdate: 'cascade'
	})
});

/**
 * An agenda item a team member follows: the papers handed in for it reach them by mail, on Slack,
 * in the summary and through one of their webhooks, as they chose. Anybody who may review papers
 * there may follow any agenda item of the conference, in their committee or another
 * (`agendaItemSubscriptionPermissions.ts`).
 */
export const agendaItemSubscription = snakeCase.table(
	'agenda_item_subscription',
	{
		...defaultIdAndTimestamps,
		teamMemberId: text()
			.notNull()
			.references(() => teamMember.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
		agendaItemId: text()
			.notNull()
			.references(() => committeeAgendaItem.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
		...paperChannelColumns()
	},
	(table) => [
		uniqueIndex('agenda_item_subscription_team_member_id_agenda_item_id_key').on(
			table.teamMemberId,
			table.agendaItemId
		),
		index('agenda_item_subscription_agenda_item_id_idx').on(table.agendaItemId)
	]
);

export const webhookFireStatus = pgEnum('webhook_fire_status', ['SENDING', 'SENT', 'FAILED']);

/**
 * A webhook called about the papers of an agenda item: what it told (`subjectId`, the newest
 * version, which is the watermark like the mail log's) and how the target answered. A failed call
 * is tried again in a later run, three times at most; one the target asked to wait for is taken
 * back. No foreign key on `subjectId`: a log row outliving its version only means telling again.
 */
export const webhookFire = snakeCase.table(
	'webhook_fire',
	{
		...defaultIdAndTimestamps,
		teamMemberId: text()
			.notNull()
			.references(() => teamMember.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
		/** Null once the webhook was deleted: the row stays the member's watermark. */
		webhookId: text().references(() => notificationWebhook.id, {
			onDelete: 'set null',
			onUpdate: 'cascade'
		}),
		agendaItemId: text()
			.notNull()
			.references(() => committeeAgendaItem.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
		subjectId: text().notNull(),
		/** The papers it named. */
		paperIds: text().array().notNull(),
		status: webhookFireStatus().notNull(),
		httpStatus: integer(),
		/** For a Claude Code routine: the session it started. */
		sessionUrl: text()
	},
	(table) => [
		index('webhook_fire_team_member_id_agenda_item_id_idx').on(
			table.teamMemberId,
			table.agendaItemId,
			table.createdAt
		),
		index('webhook_fire_webhook_id_idx').on(table.webhookId)
	]
);

/**
 * How somebody hears of changes on the papers they reviewed (`#lib/helpers/reviewedPapers`): a new
 * version handed in or saved by the team, another reviewer's review. One switch per person, the same
 * in every conference: by mail, on Slack, in the summary and through one of their webhooks. Without a
 * row the defaults hold (the column defaults). `noticesSince`: nothing before it is told (set by the
 * migration for everybody who had reviewed before, so nobody heard of old changes at once).
 * `hintShownAt`: when the note after their first review explained it, which shows once.
 */
export const reviewedPaperSetting = snakeCase.table('reviewed_paper_setting', {
	userId: userRef('cascade').primaryKey(),
	...paperChannelColumns(),
	noticesSince: timestamp({ precision: 3 }),
	hintShownAt: timestamp({ precision: 3 }),
	...defaultTimestamps
});

/** How the changes on reviewed papers reach somebody right away. */
export const reviewedPaperChannel = pgEnum('reviewed_paper_channel', ['EMAIL', 'SLACK', 'WEBHOOK']);

/**
 * One notification about changes on the papers a team member reviewed, on one channel: up to which
 * change it told (`toldUpTo`, the newest change's time, the watermark like the paper notices' logs)
 * and how it went. Written before it is sent (`SENDING`) under a lock, so two runs tell once; a
 * failed one is tried again in a later run, three times at most.
 */
export const reviewedPaperNotice = snakeCase.table(
	'reviewed_paper_notice',
	{
		...defaultIdAndTimestamps,
		teamMemberId: text()
			.notNull()
			.references(() => teamMember.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
		channel: reviewedPaperChannel().notNull(),
		toldUpTo: timestamp({ precision: 3 }).notNull(),
		/** The papers it named. */
		paperIds: text().array().notNull(),
		status: webhookFireStatus().notNull(),
		/** `WEBHOOK`: the webhook called; null once it was deleted. */
		webhookId: text().references(() => notificationWebhook.id, {
			onDelete: 'set null',
			onUpdate: 'cascade'
		}),
		httpStatus: integer(),
		/** For a Claude Code routine: the session it started. */
		sessionUrl: text()
	},
	(table) => [
		index('reviewed_paper_notice_team_member_id_channel_idx').on(
			table.teamMemberId,
			table.channel,
			table.createdAt
		),
		index('reviewed_paper_notice_webhook_id_idx').on(table.webhookId)
	]
);
