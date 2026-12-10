<!--
	@component
	The participants' "Messages" entry, with a dot while something is unread, as the messages card
	of the dashboard counts it. Live.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { fetchChats } from '#lib/api/chats';
	import NavMenuButton from '#lib/components/navMenu/NavMenuButton.svelte';
	import { unreadChats } from '#lib/components/chat/chatLabels';
	import { m } from '#lib/paraglide/messages';

	let { conferenceId, active = false }: { conferenceId: string; active?: boolean } = $props();

	const chats = $derived(await fetchChats({ conferenceId }));
	const unread = $derived(unreadChats(chats).total);
</script>

<NavMenuButton
	href={resolve(`dashboard/${conferenceId}/messages`)}
	icon="ph-chats-circle"
	title={m.chatMessages()}
	{active}
	attention={unread > 0}
	attentionLabel={m.chatUnreadCount({ count: unread })}
/>
