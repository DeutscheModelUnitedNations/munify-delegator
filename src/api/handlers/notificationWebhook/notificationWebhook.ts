import { enum_, schemaBuilder } from '#api/rumble';
import { notificationWebhookPubsub } from '#api/pubsub';
import { assertOwnWebhook, assertOwnWebhooks } from './notificationWebhookPermissions';
import {
	createWebhook,
	deleteWebhook,
	testWebhook,
	updateWebhook,
	webhooksOf,
	type WebhookInfo,
	type WebhookTestResult
} from './notificationWebhookService';
import { webhookInputSchema, webhookNameSchema } from '#lib/schemata/notificationWebhook';

/**
 * Webhooks somebody on a team saves once and picks per agenda item they follow
 * (`#api/handlers/agendaItemSubscription/`), so papers handed in there start something elsewhere:
 * a Claude Code routine preparing a review draft, or any service taking JSON. See
 * `docs/architecture/team-notifications.md`. Never for an AI assistant.
 */

const webhookKindEnum = enum_({ tsName: 'notificationWebhookKind' });

const WEBHOOK_OUTCOMES = ['SENT', 'WAIT', 'DISABLE', 'FAILED'] as const;
const webhookOutcomeEnum = schemaBuilder.enumType('WebhookOutcome', {
	description:
		'How a webhook answered: `SENT` (2xx), `WAIT` (429, it is tried again later), `DISABLE` (the token or address is wrong: a paper call switches it off), `FAILED` (anything else, or nobody answered).',
	values: WEBHOOK_OUTCOMES
});

const NotificationWebhookRef = schemaBuilder.objectRef<WebhookInfo>('NotificationWebhook');
NotificationWebhookRef.implement({
	description:
		"One of the caller's webhooks. Its token is never answered; it is replaced by entering a new one.",
	fields: (t) => ({
		id: t.id({ resolve: (webhook) => webhook.id }),
		name: t.string({ resolve: (webhook) => webhook.name }),
		kind: t.field({ type: webhookKindEnum, resolve: (webhook) => webhook.kind }),
		url: t.string({ resolve: (webhook) => webhook.url }),
		disabledAt: t.field({
			type: 'DateTime',
			nullable: true,
			description: 'When it was switched off (by its owner, or because the target refused it).',
			resolve: (webhook) => webhook.disabledAt
		}),
		disabledReason: t.string({
			nullable: true,
			description: 'What the target answered when it switched off; null when its owner did.',
			resolve: (webhook) => webhook.disabledReason
		}),
		retryAfter: t.field({
			type: 'DateTime',
			nullable: true,
			description: 'Until when the target asked to wait (429).',
			resolve: (webhook) => webhook.retryAfter
		}),
		lastFiredAt: t.field({
			type: 'DateTime',
			nullable: true,
			resolve: (webhook) => webhook.lastFiredAt
		}),
		lastStatus: t.int({
			nullable: true,
			description: 'The HTTP status of the last call; 0 when nobody answered.',
			resolve: (webhook) => webhook.lastStatus
		})
	})
});

const WebhookTestResultRef = schemaBuilder.objectRef<WebhookTestResult>('WebhookTestResult');
WebhookTestResultRef.implement({
	description: 'How the test of a webhook went.',
	fields: (t) => ({
		status: t.int({
			description: 'The HTTP status; 0 when nobody answered.',
			resolve: (result) => result.status
		}),
		outcome: t.field({ type: webhookOutcomeEnum, resolve: (result) => result.outcome }),
		sessionUrl: t.string({
			nullable: true,
			description: 'For a Claude Code routine: the session the test started.',
			resolve: (result) => result.sessionUrl
		}),
		message: t.string({
			nullable: true,
			description: 'What the target answered, shortened, when it did not take the test.',
			resolve: (result) => result.message
		})
	})
});

schemaBuilder.queryFields((t) => ({
	myNotificationWebhooks: t.field({
		description:
			"The caller's webhooks, by name, in every conference the same. FORBIDDEN for an AI assistant.",
		type: [NotificationWebhookRef],
		smartSubscription: true,
		subscribe: (instance) => {
			for (const action of ['created', 'removed', 'updated'] as const) {
				notificationWebhookPubsub.registerOnInstance({ instance, action });
			}
		},
		resolve: (_root, _args, ctx) => webhooksOf(assertOwnWebhooks(ctx))
	})
}));

schemaBuilder.mutationFields((t) => ({
	createNotificationWebhook: t.field({
		description:
			"Saves a webhook of the caller. `CLAUDE_ROUTINE`: the fire URL of a Claude Code routine's API trigger (`https://api.anthropic.com/v1/claude_code/routines/trig_…/fire`) and its token (`sk-ant-oat01-…`). `GENERIC`: any https address outside a private network, called with the token as bearer. INVALID_INPUT for an address or token that does not fit, CONFLICT for a name already taken. FORBIDDEN for an AI assistant.",
		type: 'ID',
		args: {
			name: t.arg.string({ required: true }),
			kind: t.arg({ type: webhookKindEnum, required: true }),
			url: t.arg.string({ required: true }),
			token: t.arg.string({ required: true })
		},
		validate: webhookInputSchema,
		resolve: (_root, args, ctx) =>
			createWebhook({
				userId: assertOwnWebhooks(ctx),
				name: args.name,
				kind: args.kind,
				url: args.url,
				token: args.token
			})
	}),

	updateNotificationWebhook: t.field({
		description:
			"Changes one of the caller's webhooks; what is left out stays. `enabled: true` switches it back on (and forgets a wait), `false` off. INVALID_INPUT for an address or token that does not fit its kind, CONFLICT for a name already taken, NOT_FOUND for anybody else's.",
		type: 'Boolean',
		args: {
			id: t.arg.id({ required: true }),
			name: t.arg.string().validate(webhookNameSchema.nullish()),
			url: t.arg.string(),
			token: t.arg.string(),
			enabled: t.arg.boolean()
		},
		resolve: async (_root, args, ctx) => {
			const webhook = await assertOwnWebhook({ ctx, id: args.id });
			await updateWebhook({
				webhook,
				name: args.name ?? undefined,
				url: args.url?.trim() ?? undefined,
				token: args.token?.trim() ?? undefined,
				enabled: args.enabled ?? undefined
			});
			return true;
		}
	}),

	deleteNotificationWebhook: t.field({
		description:
			"Removes one of the caller's webhooks; the agenda items using it keep their other channels. NOT_FOUND for anybody else's.",
		type: 'Boolean',
		args: { id: t.arg.id({ required: true }) },
		resolve: async (_root, args, ctx) => {
			await deleteWebhook(await assertOwnWebhook({ ctx, id: args.id }));
			return true;
		}
	}),

	testNotificationWebhook: t.field({
		description:
			"Calls one of the caller's webhooks with a test naming no papers, and answers how it went; a failing test does not switch it off. A Claude Code routine starts a session for it. NOT_FOUND for anybody else's.",
		type: WebhookTestResultRef,
		args: { id: t.arg.id({ required: true }) },
		resolve: async (_root, args, ctx) => testWebhook(await assertOwnWebhook({ ctx, id: args.id }))
	})
}));
