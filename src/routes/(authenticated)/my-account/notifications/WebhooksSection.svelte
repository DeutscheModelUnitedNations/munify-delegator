<!--
	@component
	The caller's webhooks, the same in every conference (`WebhookRow`), and adding, changing and
	deleting them. Agenda items pick one of them (`AgendaItemFollows`). Shown to whoever may follow
	agenda items, and to anybody who still has webhooks (to change or remove them); adding one only
	where they may follow.
-->
<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import ConfirmDeleteModal from '#lib/components/ConfirmDeleteModal.svelte';
	import type { WebhookKind } from '#lib/schemata/notificationWebhook';
	import WebhookFormModal from './WebhookFormModal.svelte';
	import WebhookRow from './WebhookRow.svelte';

	interface Props {
		/** The caller may follow agenda items somewhere, so a new webhook would be of use. */
		canFollow: boolean;
	}

	let { canFollow }: Props = $props();

	const webhooks = $derived(
		await client.liveQuery.myNotificationWebhooks({
			name: true,
			kind: true,
			url: true,
			disabledAt: true,
			disabledReason: true,
			retryAfter: true,
			lastFiredAt: true,
			lastStatus: true
		})
	);

	interface Editing {
		id: string;
		name: string;
		kind: WebhookKind;
		url: string;
	}

	let adding = $state(false);
	let editing = $state<Editing | undefined>();
	let deleting = $state<{ id: string; name: string } | undefined>();
</script>

{#if canFollow || webhooks.length > 0}
	<section
		class="flex flex-col gap-3"
		data-testid="webhooks-section"
		data-tour="notifications.webhooks"
	>
		<div class="flex flex-wrap items-end justify-between gap-2">
			<div>
				<h2 class="text-xl font-bold">{m.webhooks()}</h2>
				<p class="text-base-content/70 text-sm">{m.webhooksIntro()}</p>
			</div>
			{#if canFollow}
				<button type="button" class="btn btn-sm" onclick={() => (adding = true)}>
					<i aria-hidden="true" class="ph-duotone ph-plus"></i>
					{m.webhookAdd()}
				</button>
			{/if}
		</div>

		{#if webhooks.length === 0}
			<p class="text-base-content/70 text-sm" data-testid="webhooks-empty">{m.webhooksEmpty()}</p>
		{:else}
			<ul class="bg-base-100 rounded-box border-base-300 divide-base-300 divide-y border">
				{#each webhooks as webhook (webhook.id)}
					<WebhookRow
						{webhook}
						onedit={() =>
							(editing = {
								id: webhook.id,
								name: webhook.name,
								kind: webhook.kind,
								url: webhook.url
							})}
						ondelete={() => (deleting = { id: webhook.id, name: webhook.name })}
					/>
				{/each}
			</ul>
		{/if}
	</section>
{/if}

{#if adding}
	<WebhookFormModal onclose={() => (adding = false)} />
{/if}
{#if editing}
	<WebhookFormModal webhook={editing} onclose={() => (editing = undefined)} />
{/if}
{#if deleting}
	{@const target = deleting}
	<ConfirmDeleteModal
		title={m.webhookDelete()}
		text={m.webhookDeleteText({ name: target.name })}
		onConfirm={async () => {
			await client.mutate.deleteNotificationWebhook({ __args: { id: target.id } });
			deleting = undefined;
		}}
		onClose={() => (deleting = undefined)}
	/>
{/if}
