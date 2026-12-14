<!--
	@component
	What a chat in the list carries beside its latest message: that the caller muted it, that its
	inbox put it into the archive, an inbox's status while the chat is not finished (seen, being
	worked on), and the badge `listBadge` gives it (reported, or its inbox).
-->
<script lang="ts">
	import type { ChatSummary } from '#lib/api/chats';
	import { m } from '#lib/paraglide/messages';
	import { inboxName, listBadge } from './chatLabels';
	import { listStatus, TEAM_STATUS_ICON } from './readState';

	interface Props {
		chat: ChatSummary;
		/** Names the inbox on a team chat, for a list not narrowed to one inbox */
		showInbox: boolean;
	}

	let { chat, showInbox }: Props = $props();

	const badge = $derived(listBadge({ chat, showInbox }));
	const status = $derived(listStatus(chat));
</script>

{#if chat.muted}
	<span class="text-base-content/50 shrink-0" title={m.chatMutedHint()}>
		<i aria-hidden="true" class="ph-duotone ph-bell-slash"></i>
		<span class="sr-only">{m.chatMuted()}</span>
	</span>
{/if}
{#if chat.archived}
	<span class="badge badge-ghost badge-sm shrink-0 gap-1">
		<i aria-hidden="true" class="ph-duotone ph-archive"></i>
		{m.chatArchived()}
	</span>
{/if}
{#if status}
	<span
		class={[
			'badge badge-sm shrink-0 gap-1',
			status === 'IN_PROGRESS' ? 'badge-warning badge-soft' : 'badge-info badge-soft'
		]}
		data-testid="chat-list-status"
	>
		<i aria-hidden="true" class="ph-duotone ph-{TEAM_STATUS_ICON[status]}"></i>
		{status === 'IN_PROGRESS' ? m.chatStatusFilterInProgress() : m.chatTeamStatusSeen()}
	</span>
{/if}
{#if badge === 'reported'}
	<span class="badge badge-warning badge-sm shrink-0">{m.chatReported()}</span>
{:else if badge}
	<span class="badge badge-ghost badge-sm shrink-0">
		{badge.own
			? m.chatInboxTrustedOwn()
			: inboxName({
					inbox: badge.inbox,
					committeeAbbreviation: chat.committee?.abbreviation,
					roleName: chat.role?.name
				})}
	</span>
{/if}
