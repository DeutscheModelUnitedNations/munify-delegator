<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import ChatThread from '#lib/components/chat/ChatThread.svelte';
	import { chatOpenError } from '#lib/components/chat/inboxChoice';

	/**
	 * The person's chat with participant care, written from their card by those who answer that
	 * inbox, with the widget picker of the composer. Opened on the first message only: a card that is
	 * just looked at leaves no empty chat behind.
	 */
	interface Props {
		conferenceId: string;
		participantId: string;
	}

	let { conferenceId, participantId }: Props = $props();

	const chats = $derived(
		await client.liveQuery.chats({
			__args: {
				where: {
					conferenceId: { eq: conferenceId },
					participantId: { eq: participantId },
					kind: 'TEAM',
					inbox: 'PARTICIPANT_CARE'
				},
				limit: 1
			},
			inbox: true
		})
	);
	const existingId = $derived(chats.at(0)?.id);

	let openedId = $state<string | null>(null);
	let opening = $state(false);
	const chatId = $derived(existingId ?? openedId);

	async function open() {
		if (opening) return;
		opening = true;
		try {
			const chat = await client.mutate.openTeamChat({
				__args: { conferenceId, inbox: 'PARTICIPANT_CARE', participantId },
				id: true
			});
			openedId = chat.id;
		} catch (error) {
			toast.error(chatOpenError(error));
		} finally {
			opening = false;
		}
	}
</script>

{#if chatId}
	<div
		class="border-base-300 rounded-box flex h-[70vh] min-h-96 flex-col overflow-hidden border"
		data-tour="team.userCard.chat"
	>
		{#key chatId}
			<ChatThread {chatId} />
		{/key}
	</div>
{:else}
	<div class="flex flex-col items-center gap-3 py-10 text-center" data-tour="team.userCard.chat">
		<i aria-hidden="true" class="ph-duotone ph-chats-circle text-base-content/40 text-5xl"></i>
		<p class="text-base-content/70 max-w-md text-sm">{m.userCardChatEmpty()}</p>
		<button
			type="button"
			class="btn btn-primary btn-sm"
			disabled={opening}
			onclick={open}
			data-testid="user-card-chat-open"
		>
			<i aria-hidden="true" class="ph-duotone ph-chat-circle-text"></i>
			{m.userCardChatOpen()}
		</button>
	</div>
{/if}
