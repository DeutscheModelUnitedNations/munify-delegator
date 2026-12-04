<!--
	@component
	Calls one of the caller's webhooks with a test naming no papers (`testNotificationWebhook`) and
	says how it went; a Claude Code routine's session can be opened from the toast. A failing test
	does not switch the webhook off.
-->
<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { markErrorShown } from '#lib/utils/toast';
	import { webhookTestToast } from './notificationTestToast';

	interface Props {
		webhookId: string;
		/** What the webhook is called, for the button's name. */
		name: string;
		/** Why it cannot be tested now; the button is disabled then. */
		unavailable?: string;
	}

	let { webhookId, name, unavailable }: Props = $props();
	let sending = $state(false);

	const label = $derived(m.webhookTest({ name }));

	/** The test's answer; undefined when the request failed (its own toast says so). */
	async function answer() {
		try {
			return await test();
		} catch (error) {
			markErrorShown(error);
			return undefined;
		}
	}

	async function send() {
		sending = true;
		const { success, message, sessionUrl } = webhookTestToast(await answer());
		sending = false;
		if (!success) return toast.error(message);
		toast.success(message, {
			action: sessionUrl
				? { label: m.webhookOpenSession(), onClick: () => window.open(sessionUrl, '_blank') }
				: undefined
		});
	}

	function test() {
		return client.mutate.testNotificationWebhook({
			__args: { id: webhookId },
			status: true,
			outcome: true,
			sessionUrl: true,
			message: true
		});
	}
</script>

<span class="tooltip" data-tip={unavailable ?? label}>
	<button
		type="button"
		class="btn btn-ghost btn-xs btn-square"
		aria-label={label}
		disabled={sending || unavailable !== undefined}
		onclick={send}
		data-testid="webhook-test"
	>
		{#if sending}
			<span class="loading loading-spinner loading-xs" aria-hidden="true"></span>
		{:else}
			<i aria-hidden="true" class="ph-duotone ph-paper-plane-tilt"></i>
		{/if}
	</button>
</span>
