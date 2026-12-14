<!--
	@component
	What stands at the end of a thread, below its latest message. For a team inbox's chat its status
	(`ChatTeamStatusBar`); for the team in a group a plain read check, since the team reads nothing
	by opening a chat; for the participant of a team chat whether the team saw their message or is
	on it (never who).
-->
<script lang="ts">
	import { toast } from 'svelte-sonner';
	import type { OpenChat } from '#lib/api/chats';
	import { client } from '#lib/api/rumbleClient/client';
	import { isGroupChat, type ChatSide } from '#lib/helpers/chat';
	import { m } from '#lib/paraglide/messages';
	import { errorToastMessage } from '#lib/utils/toast';
	import ChatTeamStatusBar from './ChatTeamStatusBar.svelte';
	import { readsAsInbox } from './readState';

	interface Props {
		chat: OpenChat;
		side: ChatSide;
		/** A chat without messages yet has no end to show */
		empty: boolean;
		onArchived?: () => void;
	}

	let { chat, side, empty, onArchived }: Props = $props();

	let marking = $state(false);
	async function markRead() {
		marking = true;
		const promise = Promise.resolve(client.mutate.markChatRead({ __args: { chatId: chat.id } }));
		toast.promise(promise, {
			loading: m.chatSaving(),
			success: m.chatMarkedRead(),
			error: errorToastMessage
		});
		try {
			await promise;
		} catch {
			// the toast said it
		} finally {
			marking = false;
		}
	}
</script>

{#if empty}
	<!-- nothing to read yet -->
{:else if readsAsInbox({ side, kind: chat.kind })}
	<ChatTeamStatusBar {chat} {onArchived} />
{:else if side === 'TEAM' && isGroupChat(chat.kind)}
	<div class="mt-4 flex justify-center" data-testid="chat-read-check">
		{#if chat.unreadCount > 0}
			<button
				type="button"
				class="btn btn-sm btn-outline btn-primary gap-1.5"
				disabled={marking}
				onclick={markRead}
				data-testid="chat-mark-read"
			>
				<i aria-hidden="true" class="ph-duotone ph-check"></i>
				{m.chatMarkRead()}
			</button>
		{:else}
			<span class="text-base-content/60 flex items-center gap-1.5 text-sm">
				<i aria-hidden="true" class="ph-fill ph-check-circle text-success"></i>
				{m.chatReadDone()}
			</span>
		{/if}
	</div>
{:else if side === 'PARTICIPANT' && chat.teamAcknowledgement}
	<p
		class="text-base-content/70 mt-3 flex items-center justify-center gap-1.5 text-center text-xs"
		role="status"
		data-testid="chat-acknowledgement"
		data-status={chat.teamAcknowledgement}
	>
		<i
			aria-hidden="true"
			class={[
				'ph-duotone',
				chat.teamAcknowledgement === 'IN_PROGRESS' ? 'ph-hourglass-medium' : 'ph-checks'
			]}
		></i>
		{chat.teamAcknowledgement === 'IN_PROGRESS'
			? m.chatAcknowledgedInProgress()
			: m.chatAcknowledgedSeen()}
	</p>
{/if}
