<!--
	@component
	Sends the participant to the inbox that is there for their matter, with a sentence on what it is
	for and a button that opens the chat with it (their committee's chairs, say). An inbox they
	cannot reach yet (no committee before the release) says so.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { fetchChatInboxes } from '#lib/api/chats';
	import type { ChatInbox } from '#lib/helpers/chat';
	import { m } from '#lib/paraglide/messages';
	import { createChatOpener } from '../chatOpener.svelte.js';
	import WidgetAction from './WidgetAction.svelte';
	import type { WidgetContext } from './widgetContext';
	import { referralLabels } from './referralLabels';

	let { conferenceId, live, inbox }: WidgetContext & { inbox: ChatInbox | null } = $props();

	// the participant's own inboxes; the team's reading shows only what the card says
	const options = $derived(live ? await fetchChatInboxes({ conferenceId }) : []);
	// the trusted persons together, not one of them by name
	const option = $derived(
		options.find((candidate) => candidate.inbox === inbox && !candidate.trustedPersonId)
	);
	const labels = $derived(inbox ? referralLabels(inbox) : null);

	const opener = createChatOpener({
		conferenceId: () => conferenceId,
		onOpened: (chatId) =>
			// eslint-disable-next-line svelte/no-navigation-without-resolve -- resolve()d, plus the chat to open
			void goto(`${resolve(`dashboard/${conferenceId}/messages`)}?chat=${chatId}`)
	});
</script>

{#if labels}
	<p class="text-sm">
		<span class="block font-semibold">{labels.who}</span>
		{labels.what}
	</p>
	{#if live && !option}
		<p class="text-base-content/70 text-xs" data-testid="chat-widget-referral-unreachable">
			{m.chatWidgetReferralUnreachable()}
		</p>
	{:else}
		<div class="flex flex-wrap gap-2">
			<WidgetAction
				{live}
				primary
				icon="chats-circle"
				label={m.chatWidgetReferralOpen()}
				busy={opener.opening}
				onclick={() => option && opener.inbox({ option })}
			/>
		</div>
	{/if}
{/if}
