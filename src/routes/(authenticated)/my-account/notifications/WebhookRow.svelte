<!--
	@component
	One of the caller's webhooks: its kind, address, how it stands (on, waiting, switched off,
	refused by the target) and its last call, a test, a switch, and buttons to change or remove it.
-->
<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { webhookStatusOf, type WebhookStatus } from '#lib/helpers/agendaItemSubscriptions';
	import type { WebhookKind } from '#lib/schemata/notificationWebhook';
	import WebhookTestButton from './WebhookTestButton.svelte';

	interface Props {
		webhook: {
			id: string;
			name: string;
			kind: WebhookKind;
			url: string;
			disabledAt?: Date | string | null;
			disabledReason?: string | null;
			retryAfter?: Date | string | null;
			lastFiredAt?: Date | string | null;
			lastStatus?: number | null;
		};
		onedit: () => void;
		ondelete: () => void;
	}

	let { webhook, onedit, ondelete }: Props = $props();

	const dateOf = (value: Date | string | null | undefined) => (value ? new Date(value) : null);

	// a wait the target asked for ends without the webhook changing: the clock moves on its own
	let now = $state(new Date());
	$effect(() => {
		const tick = setInterval(() => (now = new Date()), 30_000);
		return () => clearInterval(tick);
	});

	const STATUS: Record<WebhookStatus, { label: () => string; badge: string; icon: string }> = {
		ACTIVE: { label: m.webhookStatusActive, badge: 'badge-success', icon: 'check-circle' },
		WAITING: { label: m.webhookStatusWaiting, badge: 'badge-warning', icon: 'hourglass' },
		OFF: { label: m.webhookStatusOff, badge: 'badge-ghost', icon: 'pause-circle' },
		REFUSED: { label: m.webhookStatusRefused, badge: 'badge-error', icon: 'warning-circle' }
	};

	const status = $derived(
		webhookStatusOf({
			webhook: {
				disabledAt: dateOf(webhook.disabledAt),
				disabledReason: webhook.disabledReason ?? null,
				retryAfter: dateOf(webhook.retryAfter)
			},
			now
		})
	);
	const lastFiredAt = $derived(
		dateOf(webhook.lastFiredAt)?.toLocaleString(getLocale(), {
			dateStyle: 'medium',
			timeStyle: 'short'
		})
	);
	const routine = $derived(webhook.kind === 'CLAUDE_ROUTINE');

	/** Switches the webhook on or off; a switch that could not be saved goes back. */
	async function setEnabled(input: HTMLInputElement) {
		const enabled = input.checked;
		try {
			await client.mutate.updateNotificationWebhook({ __args: { id: webhook.id, enabled } });
		} catch {
			// the failure is toasted globally
			input.checked = !enabled;
		}
	}
</script>

<li class="flex flex-col gap-1 p-3" data-testid="webhook-row" data-name={webhook.name}>
	<div class="flex flex-wrap items-center gap-2">
		<i aria-hidden="true" class="ph-duotone {routine ? 'ph-sparkle' : 'ph-plugs'}"></i>
		<span class="font-medium">{webhook.name}</span>
		<span class="badge badge-sm badge-outline">
			{routine ? m.webhookKindClaudeRoutine() : m.webhookKindGeneric()}
		</span>
		<span class="badge badge-sm {STATUS[status].badge}" data-testid="webhook-status">
			<i aria-hidden="true" class="ph-duotone ph-{STATUS[status].icon}"></i>
			{STATUS[status].label()}
		</span>
		<span class="grow"></span>
		<WebhookTestButton webhookId={webhook.id} name={webhook.name} />
		<input
			type="checkbox"
			class="toggle toggle-primary toggle-sm"
			aria-label={m.webhookToggle({ name: webhook.name })}
			checked={!webhook.disabledAt}
			onchange={(event) => setEnabled(event.currentTarget)}
		/>
		<button
			type="button"
			class="btn btn-ghost btn-xs btn-square"
			aria-label={m.webhookEditNamed({ name: webhook.name })}
			onclick={onedit}
		>
			<i aria-hidden="true" class="ph-duotone ph-pencil-simple"></i>
		</button>
		<button
			type="button"
			class="btn btn-ghost btn-xs btn-square text-error"
			aria-label={m.webhookDeleteNamed({ name: webhook.name })}
			onclick={ondelete}
		>
			<i aria-hidden="true" class="ph-duotone ph-trash"></i>
		</button>
	</div>
	<span class="text-base-content/70 truncate font-mono text-xs">{webhook.url}</span>
	{#if status === 'REFUSED' && webhook.disabledReason}
		<span class="text-error text-xs">
			{m.webhookRefusedBecause({ reason: webhook.disabledReason })}
		</span>
	{/if}
	{#if lastFiredAt}
		<span class="text-base-content/70 text-xs">
			{m.webhookLastCall({
				time: lastFiredAt,
				status: webhook.lastStatus ? String(webhook.lastStatus) : '–'
			})}
		</span>
	{/if}
</li>
