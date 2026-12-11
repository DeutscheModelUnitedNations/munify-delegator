import { schemaBuilder } from '#api/rumble';
import { notificationWebhookPubsub, reviewedPaperSettingPubsub } from '#api/pubsub';
import { assertCanChangeReviewedPaperSetting } from './reviewedPaperSettingPermissions';
import { reviewedPaperSettingOf, updateReviewedPaperSetting } from './reviewedPaperSettingService';

/**
 * How changes on the papers somebody reviewed reach them: a new version handed in or saved by the
 * team, another reviewer's review. One choice per person, the same in every conference. See
 * `docs/architecture/team-notifications.md`. Never for an AI assistant.
 */

type Setting = Awaited<ReturnType<typeof reviewedPaperSettingOf>>;

const ReviewedPaperSettingRef = schemaBuilder.objectRef<Setting>('ReviewedPaperSetting');
ReviewedPaperSettingRef.implement({
	description:
		'How changes on the papers the caller reviewed reach them: right away by mail, on Slack and through a webhook, and in the summary. Without a choice of their own the defaults: mail and summary.',
	fields: (t) => ({
		userId: t.id({ resolve: (setting) => setting.userId }),
		email: t.boolean({ resolve: (setting) => setting.email }),
		slack: t.boolean({ resolve: (setting) => setting.slack }),
		digest: t.boolean({ resolve: (setting) => setting.digest }),
		webhookId: t.id({
			nullable: true,
			description: 'The webhook of the caller it calls, if any (`myNotificationWebhooks`).',
			resolve: (setting) => setting.webhookId
		}),
		applies: t.boolean({
			description:
				'The caller is on the team of a conference not over with a role reviewing papers, so the choice reaches them.',
			resolve: (setting) => setting.applies
		})
	})
});

schemaBuilder.queryFields((t) => ({
	myReviewedPaperSetting: t.field({
		description:
			'How changes on the papers the caller reviewed reach them (`ReviewedPaperSetting`). FORBIDDEN for an AI assistant.',
		type: ReviewedPaperSettingRef,
		smartSubscription: true,
		subscribe: (instance) => {
			for (const table of [reviewedPaperSettingPubsub, notificationWebhookPubsub]) {
				for (const action of ['created', 'removed', 'updated'] as const) {
					table.registerOnInstance({ instance, action });
				}
			}
		},
		resolve: async (_root, _args, ctx) =>
			reviewedPaperSettingOf(await assertCanChangeReviewedPaperSetting({ ctx }))
	})
}));

schemaBuilder.mutationFields((t) => ({
	updateReviewedPaperSetting: t.field({
		description:
			"How changes on the papers the caller reviewed reach them; what is left out stays, `webhookId: null` removes the webhook. FORBIDDEN for an AI assistant, NOT_FOUND for a webhook that is not the caller's.",
		type: 'Boolean',
		args: {
			email: t.arg.boolean(),
			slack: t.arg.boolean(),
			digest: t.arg.boolean(),
			webhookId: t.arg.id()
		},
		resolve: async (_root, args, ctx) => {
			const userId = await assertCanChangeReviewedPaperSetting({ ctx, webhookId: args.webhookId });
			await updateReviewedPaperSetting({
				userId,
				change: {
					email: args.email ?? undefined,
					slack: args.slack ?? undefined,
					digest: args.digest ?? undefined,
					webhookId: args.webhookId
				}
			});
			return true;
		}
	})
}));
