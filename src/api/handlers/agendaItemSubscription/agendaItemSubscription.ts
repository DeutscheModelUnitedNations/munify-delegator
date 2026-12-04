import { enum_, schemaBuilder } from '#api/rumble';
import {
	agendaItemSubscriptionPubsub,
	committeeAgendaItemPubsub,
	notificationWebhookPubsub
} from '#api/pubsub';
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
import type { FollowableAgendaItem } from './agendaItemSubscriptionRules';
import { sendAgendaItemTest } from '#api/handlers/notification/notificationTest';
import { notificationTestResultEnum } from '#api/handlers/notification/notification';

/**
 * Following agenda items: whoever may review papers in a conference picks agenda items, in their
 * committee or another, and hears of the papers handed in there right away, by mail, on Slack,
 * through a webhook, and in the summary. See `docs/architecture/team-notifications.md`. Never for an AI
 * assistant.
 */

const notificationChannelEnum = enum_({ tsName: 'notificationChannel' });

const FollowableAgendaItemRef =
	schemaBuilder.objectRef<FollowableAgendaItem>('FollowableAgendaItem');
FollowableAgendaItemRef.implement({
	description:
		'An agenda item of the conference and whether and how the caller follows it. Not followed, the channels read as a new follow would tell.',
	fields: (t) => ({
		id: t.id({ description: 'The agenda item.', resolve: (item) => item.id }),
		title: t.string({ resolve: (item) => item.title }),
		committeeId: t.id({ resolve: (item) => item.committeeId }),
		committeeAbbreviation: t.string({ resolve: (item) => item.committeeAbbreviation }),
		committeeName: t.string({ resolve: (item) => item.committeeName }),
		ownCommittee: t.boolean({
			description:
				'The caller is a chair or consultant of its committee: its papers are in their summary anyway.',
			resolve: (item) => item.ownCommittee
		}),
		following: t.boolean({ resolve: (item) => item.following }),
		email: t.boolean({ resolve: (item) => item.email }),
		slack: t.boolean({ resolve: (item) => item.slack }),
		digest: t.boolean({ resolve: (item) => item.digest }),
		webhookId: t.id({
			nullable: true,
			description: 'The webhook of the caller it calls, if any (`myNotificationWebhooks`).',
			resolve: (item) => item.webhookId
		})
	})
});

schemaBuilder.queryFields((t) => ({
	myFollowableAgendaItems: t.field({
		description:
			"Every agenda item of the conference with whether and how the caller follows it, the caller's committees first. FORBIDDEN without `reviewPapers` there and for an AI assistant, NOT_FOUND when the caller is not on its team.",
		type: [FollowableAgendaItemRef],
		args: { conferenceId: t.arg.id({ required: true }) },
		smartSubscription: true,
		subscribe: (instance) => {
			for (const table of [
				agendaItemSubscriptionPubsub,
				committeeAgendaItemPubsub,
				notificationWebhookPubsub
			]) {
				for (const action of ['created', 'removed', 'updated'] as const) {
					table.registerOnInstance({ instance, action });
				}
			}
		},
		resolve: async (_root, args, ctx) =>
			followableAgendaItemsOf(await assertCanFollowIn({ ctx, conferenceId: args.conferenceId }))
	})
}));

schemaBuilder.mutationFields((t) => ({
	followAgendaItem: t.field({
		description:
			'The caller follows an agenda item: its papers reach them right away by mail and in the summary, until they choose otherwise (`updateAgendaItemSubscription`). FORBIDDEN without `reviewPapers` in its conference, NOT_FOUND for an unknown agenda item.',
		type: 'Boolean',
		args: { agendaItemId: t.arg.id({ required: true }) },
		resolve: async (_root, args, ctx) => {
			const { member } = await assertCanFollowAgendaItem({ ctx, agendaItemId: args.agendaItemId });
			await followAgendaItem({ teamMemberId: member.id, agendaItemId: args.agendaItemId });
			return true;
		}
	}),

	unfollowAgendaItem: t.field({
		description:
			'The caller no longer follows an agenda item. NOT_FOUND for an unknown agenda item.',
		type: 'Boolean',
		args: { agendaItemId: t.arg.id({ required: true }) },
		resolve: async (_root, args, ctx) => {
			const member = await assertCanUnfollowAgendaItem({ ctx, agendaItemId: args.agendaItemId });
			await unfollowAgendaItem({ teamMemberId: member.id, agendaItemId: args.agendaItemId });
			return true;
		}
	}),

	updateAgendaItemSubscription: t.field({
		description:
			"How a followed agenda item reaches the caller; what is left out stays, `webhookId: null` removes the webhook. Follows it first when they did not yet. FORBIDDEN without `reviewPapers`, NOT_FOUND for an unknown agenda item or a webhook that is not the caller's.",
		type: 'Boolean',
		args: {
			agendaItemId: t.arg.id({ required: true }),
			email: t.arg.boolean(),
			slack: t.arg.boolean(),
			digest: t.arg.boolean(),
			webhookId: t.arg.id()
		},
		resolve: async (_root, args, ctx) => {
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
	}),

	sendAgendaItemNotificationTest: t.field({
		description:
			'Sends the caller what a paper handed in on the agenda item would tell them, by mail or on Slack, marked as a test. FORBIDDEN without `reviewPapers`, CONFLICT for Slack while the conference has no workspace, INVALID_INPUT for the summary.',
		type: notificationTestResultEnum,
		args: {
			agendaItemId: t.arg.id({ required: true }),
			channel: t.arg({ type: notificationChannelEnum, required: true })
		},
		resolve: async (_root, args, ctx) => {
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
	})
}));
