<!--
	@component
	What the dashboard's messages card says about the caller's chats: how many hold something
	unread, and the latest of them by who they are with. Nothing while everything is read.
-->
<script lang="ts">
	import { fetchChatCounts, fetchChatsById } from '#lib/api/chats';
	import { m } from '#lib/paraglide/messages';
	import ChatAvatar from './ChatAvatar.svelte';
	import { chatAvatar, chatTitle } from './chatLabels';

	let { conferenceId }: { conferenceId: string } = $props();

	const counts = $derived(await fetchChatCounts(conferenceId));
	// a string, so a new count of the same chats does not ask for them again
	const latestIds = $derived(counts.latestUnreadChatIds.join(','));
	const latest = $derived(latestIds ? await fetchChatsById(latestIds.split(',')) : []);
</script>

{#if counts.unread > 0}
	<div class="mt-2 flex flex-col gap-1.5" data-testid="messages-link-unread">
		<span class="badge badge-primary badge-sm self-start">
			{m.chatUnreadCount({ count: counts.unread })}
		</span>
		<ul class="flex flex-col gap-1">
			{#each latest as chat (chat.id)}
				<li class="flex items-center gap-2 text-sm">
					<ChatAvatar avatar={chatAvatar(chat)} size="sm" />
					<span class="flex min-w-0 flex-col leading-tight">
						<span class="truncate font-medium">{chatTitle(chat)}</span>
						<span class="text-base-content/60 truncate text-xs">{chat.lastMessagePreview}</span>
					</span>
				</li>
			{/each}
		</ul>
	</div>
{/if}
