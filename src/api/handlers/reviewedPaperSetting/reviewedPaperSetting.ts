import { mutationField, liveQueryField, objectType } from '#api/rumble';
import { assertCanChangeReviewedPaperSetting } from './reviewedPaperSettingPermissions';
import { reviewedPaperSettingOf, updateReviewedPaperSetting } from './reviewedPaperSettingService';

/**
 * How changes on the papers somebody reviewed reach them: a new version handed in or saved by the
 * team, another reviewer's review. One choice per person, the same in every conference. See
 * `docs/architecture/team-notifications.md`. Never for an AI assistant.
 */

const ReviewedPaperSettingRef = objectType('ReviewedPaperSetting', {
	description:
		'How changes on the papers the caller reviewed reach them: right away by mail, on Slack and through a webhook, and in the summary. Without a choice of their own the defaults: mail and summary.',
	fields: {
		userId: 'ID',
		email: 'Boolean',
		slack: 'Boolean',
		digest: 'Boolean',
		webhookId: {
			type: 'ID',
			nullable: true,
			description: 'The webhook of the caller it calls, if any (`myNotificationWebhooks`).'
		},
		applies: {
			type: 'Boolean',
			description:
				'The caller is on the team of a conference not over with a role reviewing papers, so the choice reaches them.'
		}
	}
});

liveQueryField(['reviewedPaperSetting', 'notificationWebhook'])('myReviewedPaperSetting', {
	description:
		'How changes on the papers the caller reviewed reach them (`ReviewedPaperSetting`). FORBIDDEN for an AI assistant.',
	type: ReviewedPaperSettingRef,
	resolve: async ({ context: ctx }) =>
		reviewedPaperSettingOf(await assertCanChangeReviewedPaperSetting({ ctx }))
});

mutationField('updateReviewedPaperSetting', {
	description:
		"How changes on the papers the caller reviewed reach them; what is left out stays, `webhookId: null` removes the webhook. FORBIDDEN for an AI assistant, NOT_FOUND for a webhook that is not the caller's.",
	type: 'Boolean',
	args: {
		email: { type: 'Boolean', nullable: true },
		slack: { type: 'Boolean', nullable: true },
		digest: { type: 'Boolean', nullable: true },
		webhookId: { type: 'ID', nullable: true }
	},
	resolve: async ({ args, context: ctx }) => {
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
});
