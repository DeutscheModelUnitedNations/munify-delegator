<!--
	@component
	What the team sees above a committee or role group while the groups are still closed to
	participants: it can already write in, they read it once the groups are opened. Nothing for
	other chats or sides.
-->
<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';
	import type { OpenChat } from '#lib/api/chats';
	import { m } from '#lib/paraglide/messages';
	import type { ChatSide } from '#lib/helpers/chat';

	let { chat, side }: { chat: Pick<OpenChat, 'kind' | 'conferenceId'>; side: ChatSide } = $props();

	const conferenceId = $derived(chat.conferenceId);
	const teamInGroup = $derived(
		side === 'TEAM' && (chat.kind === 'COMMITTEE' || chat.kind === 'ROLE')
	);
	const conference = $derived(
		teamInGroup
			? await client.liveQuery.conference({
					__args: { id: conferenceId },
					groupChatsEnabled: true
				})
			: null
	);
</script>

{#if conference && !conference.groupChatsEnabled}
	<p
		class="bg-info/10 border-info/30 flex items-start gap-2 border-b px-4 py-2 text-sm"
		role="status"
		data-testid="team-group-closed"
	>
		<i aria-hidden="true" class="ph-duotone ph-lock-simple text-info mt-0.5 text-base"></i>
		<span>{m.chatTeamGroupsClosedHint()}</span>
	</p>
{/if}
