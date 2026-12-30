<!--
	@component
	The participants' "Messages" entry, with a dot while something is unread, as the messages card
	of the dashboard counts it. Live.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { fetchChatCounts } from '#lib/api/chats';
	import NavMenuButton from '#lib/components/navMenu/NavMenuButton.svelte';
	import { m } from '#lib/paraglide/messages';

	let { conferenceId, active = false }: { conferenceId: string; active?: boolean } = $props();

	const counts = $derived(await fetchChatCounts(conferenceId));
	const unread = $derived(counts.unread);
</script>

<NavMenuButton
	href={resolve(`dashboard/${conferenceId}/messages`)}
	icon="ph-chats-circle"
	title={m.chatMessages()}
	{active}
	attention={unread > 0}
	attentionLabel={m.chatUnreadCount({ count: unread })}
/>
