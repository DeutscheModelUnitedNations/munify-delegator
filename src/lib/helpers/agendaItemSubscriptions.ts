import { rolesWithTeamPermission } from '#lib/helpers/teamRoles';

/**
 * Following agenda items (`agendaItemSubscription`): who may, what a new follow tells, and on which
 * channels the papers handed in there reach somebody. Shared by the settings page, the API and the
 * paper notices (`#api/handlers/notification/paperNotices.ts`).
 */

/** How a new follow tells: right away by mail and in the summary; Slack and a webhook are chosen. */
export const FOLLOW_DEFAULTS = { email: true, slack: false, digest: true } as const;

/** Whether a team role may follow agenda items: the roles reviewing papers (`reviewPapers`). */
export function mayFollowAgendaItems(role: string) {
	const roles: readonly string[] = rolesWithTeamPermission('reviewPapers') ?? [];
	return roles.includes(role);
}

/** How the papers of an agenda item reach somebody right away. */
export type PaperChannel = 'EMAIL' | 'SLACK' | 'WEBHOOK';

/** What decides whether a followed agenda item's webhook may be called now. */
export interface WebhookState {
	disabledAt: Date | null;
	retryAfter: Date | null;
}

/** Whether a webhook may be called now: switched on, not asked to wait, in a conference allowing AI. */
export function webhookUsable({
	webhook,
	aiAllowed,
	now
}: {
	webhook: WebhookState | undefined;
	aiAllowed: boolean;
	now: Date;
}) {
	if (!webhook || !aiAllowed) return false;
	if (webhook.disabledAt) return false;
	return !webhook.retryAfter || webhook.retryAfter <= now;
}

/** The channels a followed agenda item tells on right now. */
export function subscriptionChannels({
	subscription,
	role,
	slackAvailable,
	webhook,
	aiAllowed,
	now
}: {
	subscription: { email: boolean; slack: boolean; webhookId: string | null };
	role: string;
	slackAvailable: boolean;
	webhook: WebhookState | undefined;
	aiAllowed: boolean;
	now: Date;
}): PaperChannel[] {
	if (!mayFollowAgendaItems(role)) return [];
	const channels: PaperChannel[] = [];
	if (subscription.email) channels.push('EMAIL');
	if (subscription.slack && slackAvailable) channels.push('SLACK');
	if (subscription.webhookId && webhookUsable({ webhook, aiAllowed, now })) {
		channels.push('WEBHOOK');
	}
	return channels;
}

/**
 * How a webhook stands, for its owner: `ACTIVE`, `WAITING` (the target asked to wait),
 * `OFF` (switched off by its owner) or `REFUSED` (switched off because the target refused it).
 */
export type WebhookStatus = 'ACTIVE' | 'WAITING' | 'OFF' | 'REFUSED';

export function webhookStatusOf({
	webhook,
	now
}: {
	webhook: WebhookState & { disabledReason: string | null };
	now: Date;
}): WebhookStatus {
	if (webhook.disabledAt) return webhook.disabledReason ? 'REFUSED' : 'OFF';
	return webhook.retryAfter && webhook.retryAfter > now ? 'WAITING' : 'ACTIVE';
}

/** A channel switch of the settings page (mail, Slack, summary). */
export type ChannelSwitch = 'email' | 'slack' | 'digest';

/** The granular change one switch makes: that channel set, the others left out. */
export function channelChange({ channel, enabled }: { channel: ChannelSwitch; enabled: boolean }) {
	return {
		email: channel === 'email' ? enabled : undefined,
		slack: channel === 'slack' ? enabled : undefined,
		digest: channel === 'digest' ? enabled : undefined
	};
}
