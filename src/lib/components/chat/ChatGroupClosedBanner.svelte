<!--
	@component
	What the team sees above a committee or role group while the groups are still closed to
	participants: it can already write in, they read it once the groups are opened. Nothing for
	other chats or sides. Whoever places the thread knows whether the groups are open.
-->
<script lang="ts">
	import { isGroupChat, type ChatKind, type ChatSide } from '#lib/helpers/chat';
	import { m } from '#lib/paraglide/messages';

	let { closed, kind, side }: { closed: boolean; kind: ChatKind; side: ChatSide } = $props();
</script>

{#if closed && side === 'TEAM' && isGroupChat(kind)}
	<p
		class="bg-info/10 border-info/30 flex items-start gap-2 border-b px-4 py-2 text-sm"
		role="status"
		data-testid="team-group-closed"
	>
		<i aria-hidden="true" class="ph-duotone ph-lock-simple text-info mt-0.5 text-base"></i>
		<span>{m.chatTeamGroupsClosedHint()}</span>
	</p>
{/if}
