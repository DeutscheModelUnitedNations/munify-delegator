import { mutationField, liveQueryField, objectType, databaseEnum } from '#api/rumble';
import { apiError } from '#api/services/errors';
import { m } from '#lib/paraglide/messages';
import {
	assertCanFollowAgendaItem,
	assertCanFollowIn,
	assertCanUnfollowAgendaItem
} from './agendaItemSubscriptionPermissions';
import {
	followAgendaItem,
	followableAgendaItemsOf,
	unfollowAgendaItem,
	updateAgendaItemSubscription
} from './agendaItemSubscriptionService';
import { sendAgendaItemTest } from '#api/handlers/notification/notificationTest';
import { notificationTestResultEnum } from '#api/handlers/notification/notification';

/**
 * Following agenda items: whoever may review papers in a conference picks agenda items, in their
 * committee or another, and hears of the papers handed in there right away, by mail, on Slack,
 * through a webhook, and in the summary. See `docs/architecture/team-notifications.md`. Never for an AI
 * assistant.
 */

const notificationChannelEnum = databaseEnum('notificationChannel');

const FollowableAgendaItemRef = objectType('FollowableAgendaItem', {
	description:
		'An agenda item of the conference and whether and how the caller follows it. Not followed, the channels read as a new follow would tell.',
	fields: {
		id: { type: 'ID', description: 'The agenda item.' },
		title: 'String',
		committeeId: 'ID',
		committeeAbbreviation: 'String',
		committeeName: 'String',
		ownCommittee: {
			type: 'Boolean',
			description:
				'The caller is a chair or consultant of its committee: its papers are in their summary anyway.'
		},
		following: 'Boolean',
		email: 'Boolean',
		slack: 'Boolean',
		digest: 'Boolean',
		webhookId: {
			type: 'ID',
			nullable: true,
			description: 'The webhook of the caller it calls, if any (`myNotificationWebhooks`).'
		}
	}
});

liveQueryField(['agendaItemSubscription', 'committeeAgendaItem', 'notificationWebhook'])(
	'myFollowableAgendaItems',
	{
		description:
			"Every agenda item of the conference with whether and how the caller follows it, the caller's committees first. FORBIDDEN without `reviewPapers` there and for an AI assistant, NOT_FOUND when the caller is not on its team.",
		type: [FollowableAgendaItemRef],
		args: { conferenceId: 'ID' },
		resolve: async ({ args, context: ctx }) =>
			followableAgendaItemsOf(await assertCanFollowIn({ ctx, conferenceId: args.conferenceId }))
	}
);

mutationField('followAgendaItem', {
	description:
		'The caller follows an agenda item: its papers reach them right away by mail and in the summary, until they choose otherwise (`updateAgendaItemSubscription`). FORBIDDEN without `reviewPapers` in its conference, NOT_FOUND for an unknown agenda item.',
	type: 'Boolean',
	args: { agendaItemId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		const { member } = await assertCanFollowAgendaItem({ ctx, agendaItemId: args.agendaItemId });
		await followAgendaItem({ teamMemberId: member.id, agendaItemId: args.agendaItemId });
		return true;
	}
});

mutationField('unfollowAgendaItem', {
	description: 'The caller no longer follows an agenda item. NOT_FOUND for an unknown agenda item.',
	type: 'Boolean',
	args: { agendaItemId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		const member = await assertCanUnfollowAgendaItem({ ctx, agendaItemId: args.agendaItemId });
		await unfollowAgendaItem({ teamMemberId: member.id, agendaItemId: args.agendaItemId });
		return true;
	}
});

mutationField('updateAgendaItemSubscription', {
	description:
		"How a followed agenda item reaches the caller; what is left out stays, `webhookId: null` removes the webhook. Follows it first when they did not yet. FORBIDDEN without `reviewPapers`, NOT_FOUND for an unknown agenda item or a webhook that is not the caller's.",
	type: 'Boolean',
	args: {
		agendaItemId: 'ID',
		email: { type: 'Boolean', nullable: true },
		slack: { type: 'Boolean', nullable: true },
		digest: { type: 'Boolean', nullable: true },
		webhookId: { type: 'ID', nullable: true }
	},
	resolve: async ({ args, context: ctx }) => {
		const { member } = await assertCanFollowAgendaItem({
			ctx,
			agendaItemId: args.agendaItemId,
			webhookId: args.webhookId
		});
		await updateAgendaItemSubscription({
			teamMemberId: member.id,
			agendaItemId: args.agendaItemId,
			change: {
				email: args.email ?? undefined,
				slack: args.slack ?? undefined,
				digest: args.digest ?? undefined,
				webhookId: args.webhookId
			}
		});
		return true;
	}
});

mutationField('sendAgendaItemNotificationTest', {
	description:
		'Sends the caller what a paper handed in on the agenda item would tell them, by mail or on Slack, marked as a test. FORBIDDEN without `reviewPapers`, CONFLICT for Slack while the conference has no workspace, INVALID_INPUT for the summary.',
	type: notificationTestResultEnum,
	args: { agendaItemId: 'ID', channel: notificationChannelEnum },
	resolve: async ({ args, context: ctx }) => {
		const { member, agendaItem } = await assertCanFollowAgendaItem({
			ctx,
			agendaItemId: args.agendaItemId
		});
		const { channel } = args;
		if (channel === 'DIGEST') {
			throw apiError({ code: 'INVALID_INPUT', message: m.notificationTestNoDigest() });
		}
		return sendAgendaItemTest({
			member,
			conferenceId: agendaItem.conferenceId,
			agendaItem,
			channel,
			origin: ctx.requestUrl().origin
		});
	}
});
