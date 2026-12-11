<!--
	@component
	"Not sure? Ask the team": one button per team inbox an author can ask about their paper
	(`paperQuestionInboxes`): the committee's chairs and consultants and participant care. A click
	opens (or finds) the chat with that inbox and goes there. Renders nothing when none reaches the
	caller.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { fetchChatInboxes } from '#lib/api/chats';
	import { m } from '#lib/paraglide/messages';
	import { createChatOpener } from '#lib/components/chat/chatOpener.svelte.js';
	import { INBOX_ICON, inboxName } from '#lib/components/chat/chatLabels';
	import { paperQuestionInboxes } from './paperQuestionInboxes';

	interface Props {
		conferenceId: string;
		/** The committee of the paper's agenda item; null for a paper without one. */
		committeeId: string | null;
		/** Called before leaving the page for the chat, e.g. to keep what was written. */
		onLeave?: () => void;
	}

	let { conferenceId, committeeId, onLeave }: Props = $props();

	const inboxes = $derived(await fetchChatInboxes({ conferenceId }));
	const options = $derived(paperQuestionInboxes({ inboxes, committeeId }));

	const opener = createChatOpener({
		conferenceId: () => conferenceId,
		onOpened: (chatId) => {
			onLeave?.();
			goto(resolve(`dashboard/${conferenceId}/messages?chat=${chatId}`));
		}
	});
</script>

{#if options.length > 0}
	<div class="flex flex-col gap-2" data-testid="existing-paper-ask-team">
		<p class="text-sm">{m.existingPaperModalAskTeam()}</p>
		<div class="flex flex-wrap gap-2">
			{#each options as option (`${option.inbox}/${option.committeeId}`)}
				<button
					type="button"
					class="btn btn-sm btn-outline"
					disabled={opener.opening}
					onclick={() => opener.inbox({ option })}
				>
					<i aria-hidden="true" class="ph-duotone ph-{INBOX_ICON[option.inbox]}"></i>
					{inboxName(option)}
				</button>
			{/each}
		</div>
	</div>
{/if}
