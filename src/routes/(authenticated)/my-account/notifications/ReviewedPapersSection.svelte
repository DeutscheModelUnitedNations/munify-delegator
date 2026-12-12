<!--
	@component
	How changes on the papers the caller reviewed reach them, one choice for every conference: a new
	version handed in or saved by the team, another reviewer's review. By mail, on Slack, in the
	summary and through one of their webhooks. Shown to whoever reviews papers on a team; every
	switch saves right away, one that could not be saved goes back.
-->
<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import WebhookPicker from './WebhookPicker.svelte';
	import { channelChange, type ChannelSwitch } from '#lib/helpers/agendaItemSubscriptions';

	const [setting, storedWebhooks] = $derived(
		await Promise.all([
			client.liveQuery.myReviewedPaperSetting({
				email: true,
				slack: true,
				digest: true,
				webhookId: true,
				applies: true
			}),
			client.liveQuery.myNotificationWebhooks({ name: true, disabledAt: true })
		])
	);

	const webhooks = $derived(
		storedWebhooks.map((stored) => ({
			id: stored.id,
			name: stored.name,
			disabled: !!stored.disabledAt
		}))
	);

	/** Saves a switch; one that could not be saved goes back to where it was. */
	async function saveToggle({
		input,
		channel
	}: {
		input: HTMLInputElement;
		channel: ChannelSwitch;
	}) {
		const enabled = input.checked;
		try {
			await client.mutate.updateReviewedPaperSetting({
				__args: channelChange({ channel, enabled })
			});
		} catch {
			// the failure is toasted globally
			input.checked = !enabled;
		}
	}

	async function setWebhook(select: HTMLSelectElement) {
		const previous = setting.webhookId ?? '';
		try {
			await client.mutate.updateReviewedPaperSetting({
				__args: { webhookId: select.value === '' ? null : select.value }
			});
		} catch {
			select.value = previous;
		}
	}
</script>

{#snippet channel(key: ChannelSwitch, label: string, checked: boolean)}
	<label class="flex cursor-pointer items-center gap-2">
		<input
			type="checkbox"
			class="checkbox checkbox-sm"
			{checked}
			onchange={(event) => saveToggle({ input: event.currentTarget, channel: key })}
			data-testid="reviewed-papers-channel"
			data-channel={key}
		/>
		{label}
	</label>
{/snippet}

{#if setting.applies}
	<section
		class="flex flex-col gap-3"
		data-testid="reviewed-papers-section"
		data-tour="notifications.reviewedPapers"
	>
		<div>
			<h2 class="text-xl font-bold">{m.reviewedPapersSettingTitle()}</h2>
			<p class="text-base-content/70 text-sm">{m.reviewedPapersSettingIntro()}</p>
		</div>
		<div
			class="bg-base-100 rounded-box border-base-300 flex flex-wrap items-center gap-x-5 gap-y-2 border p-4 text-sm"
		>
			{@render channel('email', m.notificationsChannelEmail(), setting.email)}
			{@render channel('slack', m.notificationsChannelSlack(), setting.slack)}
			{@render channel('digest', m.notificationsChannelDigest(), setting.digest)}
			<WebhookPicker
				label={m.reviewedPapersSettingWebhook()}
				value={setting.webhookId}
				{webhooks}
				testId="reviewed-papers-webhook"
				onpick={setWebhook}
			/>
		</div>
		<p class="text-base-content/70 text-xs">{m.reviewedPapersSettingNote()}</p>
	</section>
{/if}
