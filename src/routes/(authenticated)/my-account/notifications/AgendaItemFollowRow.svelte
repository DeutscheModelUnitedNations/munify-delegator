<!--
	@component
	One agenda item the caller may follow: whether they do, and then how papers handed in there
	reach them: mail and Slack (each with a test), the summary, and one of their webhooks. Every
	switch saves right away; one that could not be saved goes back.
-->
<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { markErrorShown } from '#lib/utils/toast';
	import { notificationTestToast } from './notificationTestToast';
	import WebhookTestButton from './WebhookTestButton.svelte';

	interface Props {
		item: {
			id: string;
			title: string;
			ownCommittee: boolean;
			following: boolean;
			email: boolean;
			slack: boolean;
			digest: boolean;
			webhookId?: string | null;
		};
		webhooks: { id: string; name: string; disabled: boolean }[];
		/** Why Slack cannot be tested (no workspace). */
		slackTestUnavailable?: string;
	}

	let { item, webhooks, slackTestUnavailable }: Props = $props();
	let testing = $state<'EMAIL' | 'SLACK' | undefined>();

	const webhook = $derived(webhooks.find((candidate) => candidate.id === item.webhookId));

	/** Saves a switch; one that could not be saved goes back to where it was. */
	async function saveToggle({
		input,
		change
	}: {
		input: HTMLInputElement;
		change: (checked: boolean) => Promise<unknown>;
	}) {
		const checked = input.checked;
		try {
			await change(checked);
		} catch {
			// the failure is toasted globally
			input.checked = !checked;
		}
	}

	const setFollowing = (following: boolean) =>
		following
			? client.mutate.followAgendaItem({ __args: { agendaItemId: item.id } })
			: client.mutate.unfollowAgendaItem({ __args: { agendaItemId: item.id } });

	const setChannel = (channel: 'email' | 'slack' | 'digest') => (enabled: boolean) =>
		client.mutate.updateAgendaItemSubscription({
			__args: {
				agendaItemId: item.id,
				email: channel === 'email' ? enabled : undefined,
				slack: channel === 'slack' ? enabled : undefined,
				digest: channel === 'digest' ? enabled : undefined
			}
		});

	async function setWebhook(select: HTMLSelectElement) {
		const previous = item.webhookId ?? '';
		try {
			await client.mutate.updateAgendaItemSubscription({
				__args: { agendaItemId: item.id, webhookId: select.value === '' ? null : select.value }
			});
		} catch {
			select.value = previous;
		}
	}

	async function test(channel: 'EMAIL' | 'SLACK') {
		testing = channel;
		let result: string | undefined;
		try {
			// a scalar answer comes wrapped: read it as the plain value it is
			result = String(
				await client.mutate.sendAgendaItemNotificationTest({
					__args: { agendaItemId: item.id, channel }
				})
			);
		} catch (error) {
			markErrorShown(error);
			result = undefined;
		} finally {
			testing = undefined;
		}
		const { success, message } = notificationTestToast({ channel, result });
		if (success) toast.success(message);
		else toast.error(message);
	}
</script>

{#snippet testButton(channel: 'EMAIL' | 'SLACK', label: string, unavailable?: string)}
	<span class="tooltip" data-tip={unavailable ?? label}>
		<button
			type="button"
			class="btn btn-ghost btn-xs btn-square"
			aria-label={label}
			disabled={testing !== undefined || unavailable !== undefined}
			onclick={() => test(channel)}
			data-testid="agenda-item-test"
			data-channel={channel}
		>
			{#if testing === channel}
				<span class="loading loading-spinner loading-xs" aria-hidden="true"></span>
			{:else}
				<i aria-hidden="true" class="ph-duotone ph-paper-plane-tilt"></i>
			{/if}
		</button>
	</span>
{/snippet}

<li class="flex flex-col gap-2 py-2" data-testid="agenda-item-follow" data-title={item.title}>
	<label class="flex cursor-pointer items-center gap-3">
		<input
			type="checkbox"
			class="toggle toggle-primary toggle-sm"
			checked={item.following}
			onchange={(event) => saveToggle({ input: event.currentTarget, change: setFollowing })}
		/>
		<span class="font-medium">{m.followAgendaItem({ agendaItem: item.title })}</span>
	</label>

	{#if item.following}
		<div class="flex flex-wrap items-center gap-x-5 gap-y-2 pl-12 text-sm">
			<span class="flex items-center gap-1">
				<label class="flex cursor-pointer items-center gap-2">
					<input
						type="checkbox"
						class="checkbox checkbox-sm"
						checked={item.email}
						onchange={(event) =>
							saveToggle({ input: event.currentTarget, change: setChannel('email') })}
					/>
					{m.notificationsChannelEmail()}
				</label>
				{@render testButton('EMAIL', m.notificationsTestEmail({ topic: item.title }))}
			</span>
			<span class="flex items-center gap-1">
				<label class="flex cursor-pointer items-center gap-2">
					<input
						type="checkbox"
						class="checkbox checkbox-sm"
						checked={item.slack}
						onchange={(event) =>
							saveToggle({ input: event.currentTarget, change: setChannel('slack') })}
					/>
					{m.notificationsChannelSlack()}
				</label>
				{@render testButton(
					'SLACK',
					m.notificationsTestSlack({ topic: item.title }),
					slackTestUnavailable
				)}
			</span>
			<label class="flex cursor-pointer items-center gap-2">
				<input
					type="checkbox"
					class="checkbox checkbox-sm"
					checked={item.digest}
					onchange={(event) =>
						saveToggle({ input: event.currentTarget, change: setChannel('digest') })}
				/>
				{m.notificationsChannelDigest()}
			</label>
			<span class="flex items-center gap-1">
				<select
					class="select select-sm w-48"
					aria-label={m.followAgendaItemWebhook({ agendaItem: item.title })}
					value={item.webhookId ?? ''}
					onchange={(event) => setWebhook(event.currentTarget)}
					data-testid="agenda-item-webhook"
				>
					<option value="">{m.followAgendaItemNoWebhook()}</option>
					{#each webhooks as candidate (candidate.id)}
						<option value={candidate.id}>
							{candidate.disabled
								? m.followAgendaItemWebhookOff({ name: candidate.name })
								: candidate.name}
						</option>
					{/each}
				</select>
				{#if webhook}
					<WebhookTestButton webhookId={webhook.id} name={webhook.name} />
				{/if}
			</span>
		</div>
		{#if item.ownCommittee}
			<p class="text-base-content/70 pl-12 text-xs">{m.followAgendaItemOwnCommittee()}</p>
		{/if}
	{/if}
</li>
