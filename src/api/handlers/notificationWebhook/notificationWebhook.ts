import { validated } from '#api/services/argSchemas';
import { mutationField, liveQueryField, enumType, objectType, databaseEnum } from '#api/rumble';
import { assertOwnWebhook, assertOwnWebhooks } from './notificationWebhookPermissions';
import {
	createWebhook,
	deleteWebhook,
	testWebhook,
	updateWebhook,
	webhooksOf
} from './notificationWebhookService';
import { webhookUpdateArgsOf } from './webhookRules';
import { webhookInputSchema, webhookNameSchema } from '#lib/schemata/notificationWebhook';

/**
 * Webhooks somebody on a team saves once and picks per agenda item they follow
 * (`#api/handlers/agendaItemSubscription/`), so papers handed in there start something elsewhere:
 * a Claude Code routine preparing a review draft, or any service taking JSON. See
 * `docs/architecture/team-notifications.md`. Never for an AI assistant.
 */

const webhookKindEnum = databaseEnum('notificationWebhookKind');

const WEBHOOK_OUTCOMES = ['SENT', 'WAIT', 'DISABLE', 'FAILED'] as const;
const webhookOutcomeEnum = enumType('WebhookOutcome', {
	description:
		'How a webhook answered: `SENT` (2xx), `WAIT` (429, it is tried again later), `DISABLE` (the token or address is wrong: a paper call switches it off), `FAILED` (anything else, or nobody answered).',
	values: WEBHOOK_OUTCOMES
});

const NotificationWebhookRef = objectType('NotificationWebhook', {
	description:
		"One of the caller's webhooks. Its token is never answered; it is replaced by entering a new one.",
	fields: {
		id: 'ID',
		name: 'String',
		kind: webhookKindEnum,
		url: 'String',
		disabledAt: {
			type: 'DateTime',
			nullable: true,
			description: 'When it was switched off (by its owner, or because the target refused it).'
		},
		disabledReason: {
			type: 'String',
			nullable: true,
			description: 'What the target answered when it switched off; null when its owner did.'
		},
		retryAfter: {
			type: 'DateTime',
			nullable: true,
			description: 'Until when the target asked to wait (429).'
		},
		lastFiredAt: {
			type: 'DateTime',
			nullable: true
		},
		lastStatus: {
			type: 'Int',
			nullable: true,
			description: 'The HTTP status of the last call; 0 when nobody answered.'
		}
	}
});

const WebhookTestResultRef = objectType('WebhookTestResult', {
	description: 'How the test of a webhook went.',
	fields: {
		status: {
			type: 'Int',
			description: 'The HTTP status; 0 when nobody answered.'
		},
		outcome: webhookOutcomeEnum,
		sessionUrl: {
			type: 'String',
			nullable: true,
			description: 'For a Claude Code routine: the session the test started.'
		},
		message: {
			type: 'String',
			nullable: true,
			description: 'What the target answered, shortened, when it did not take the test.'
		}
	}
});

liveQueryField(['notificationWebhook'])('myNotificationWebhooks', {
	description:
		"The caller's webhooks, by name, in every conference the same. FORBIDDEN for an AI assistant.",
	type: [NotificationWebhookRef],
	resolve: ({ context: ctx }) => webhooksOf(assertOwnWebhooks(ctx))
});

mutationField('createNotificationWebhook', {
	description:
		"Saves a webhook of the caller. `CLAUDE_ROUTINE`: the fire URL of a Claude Code routine's API trigger (`https://api.anthropic.com/v1/claude_code/routines/trig_…/fire`) and its token (`sk-ant-oat01-…`). `GENERIC`: any https address outside a private network, called with the token as bearer. INVALID_INPUT for an address or token that does not fit, CONFLICT for a name already taken. FORBIDDEN for an AI assistant.",
	type: 'ID',
	args: { name: 'String', kind: webhookKindEnum, url: 'String', token: 'String' },
	resolve: ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, whole: webhookInputSchema });
		return createWebhook({
			userId: assertOwnWebhooks(ctx),
			name: args.name,
			kind: args.kind,
			url: args.url,
			token: args.token
		});
	}
});

mutationField('updateNotificationWebhook', {
	description:
		"Changes one of the caller's webhooks; what is left out stays. `enabled: true` switches it back on (and forgets a wait), `false` off. INVALID_INPUT for an address or token that does not fit its kind, CONFLICT for a name already taken, NOT_FOUND for anybody else's.",
	type: 'Boolean',
	args: {
		id: 'ID',
		name: { type: 'String', nullable: true },
		url: { type: 'String', nullable: true },
		token: { type: 'String', nullable: true },
		enabled: { type: 'Boolean', nullable: true }
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { name: webhookNameSchema.nullish() } });
		const webhook = await assertOwnWebhook({ ctx, id: args.id });
		await updateWebhook({ webhook, ...webhookUpdateArgsOf(args) });
		return true;
	}
});

mutationField('deleteNotificationWebhook', {
	description:
		"Removes one of the caller's webhooks; the agenda items using it keep their other channels. NOT_FOUND for anybody else's.",
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await deleteWebhook(await assertOwnWebhook({ ctx, id: args.id }));
		return true;
	}
});

mutationField('testNotificationWebhook', {
	description:
		"Calls one of the caller's webhooks with a test naming no papers, and answers how it went; a failing test does not switch it off. A Claude Code routine starts a session for it. NOT_FOUND for anybody else's.",
	type: WebhookTestResultRef,
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) =>
		testWebhook(await assertOwnWebhook({ ctx, id: args.id }))
});
