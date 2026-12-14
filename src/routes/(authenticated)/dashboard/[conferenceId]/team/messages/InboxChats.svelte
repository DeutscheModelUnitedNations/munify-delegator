<!--
	@component
	The chats of the inboxes the caller answers, as a messenger: all of them at once, narrowed to
	one kind of inbox or one inbox by the filter, the open ones in the list and the archived ones (put away until their
	next message) only once the archive is shown. A second filter keeps what is still open or being
	worked on (`keptByStatus`). Reported chats waiting for participant care show
	as a banner above the list.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import type { ChatSummary } from '#lib/api/chats';
	import ChatListHeader from '#lib/components/chat/ChatListHeader.svelte';
	import ChatWorkspace from '#lib/components/chat/ChatWorkspace.svelte';
	import MarkGroupsReadButton from '#lib/components/chat/MarkGroupsReadButton.svelte';
	import { keptByStatus, unreadInGroups, type StatusFilter } from '#lib/components/chat/readState';
	import StatusFilterChips from './StatusFilterChips.svelte';
	import { m } from '#lib/paraglide/messages';
	import { createChatOpener } from '#lib/components/chat/chatOpener.svelte.js';
	import ArchiveToggle from './ArchiveToggle.svelte';
	import InboxFilter from './InboxFilter.svelte';
	import {
		inboxFilter,
		inboxGroups,
		inboxKey,
		listedChats,
		teamInboxName,
		unreadByInbox,
		type TeamInbox
	} from './teamInboxes';

	interface Props {
		conferenceId: string;
		/** The chats of every inbox the caller answers, archived ones included */
		chats: readonly ChatSummary[];
		inboxes: readonly TeamInbox[];
		/** The filter key (an inbox's or a kind's) the list is narrowed to; null for all */
		selectedInbox: string | null;
		onInbox: (key: string | null) => void;
		/** Offers "new message" */
		onNew?: () => void;
		selectedId: string | null;
		onSelect: (id: string | null) => void;
		showArchive: boolean;
		onArchive: (shown: boolean) => void;
		/** How many reported chats wait; undefined for who does not get the reports */
		reported?: number;
		paperId: string | null;
		onPaperSent: () => void;
		/** The committee and role groups are still closed to participants */
		groupsClosed: boolean;
	}

	let {
		conferenceId,
		chats,
		inboxes,
		selectedInbox,
		onInbox,
		onNew,
		selectedId,
		onSelect,
		showArchive,
		onArchive,
		reported,
		paperId,
		onPaperSent,
		groupsClosed
	}: Props = $props();

	const unreadOf = $derived(unreadByInbox(chats));
	const groups = $derived(inboxGroups(inboxes));
	const filter = $derived(inboxFilter({ groups, selected: selectedInbox }));
	const shownChats = $derived(
		filter ? chats.filter((chat) => filter.keys.has(inboxKey(chat))) : chats
	);
	let statusFilter = $state<StatusFilter>('ALL');
	const statusChats = $derived(
		shownChats.filter((chat) => keptByStatus({ chat, filter: statusFilter }))
	);
	const listed = $derived(listedChats({ chats: statusChats, showArchive }));
	// the groups in view, which the team writes into without waiting for a participant
	const shownGroups = $derived(
		(filter ? (filter.inbox ? [filter.inbox] : filter.group.inboxes) : inboxes).filter(
			(inbox) => inbox.group
		)
	);
	const opener = createChatOpener({
		conferenceId: () => conferenceId,
		onOpened: (chatId) => onSelect(chatId)
	});
</script>

{#snippet groupButtons()}
	{#if shownGroups.length > 0}
		<ul class="flex flex-wrap justify-center gap-2" data-testid="team-group-buttons">
			{#each shownGroups as inbox (inbox.key)}
				{@const group = inbox.group}
				{#if group}
					<li>
						<button
							type="button"
							class="btn btn-sm btn-outline"
							disabled={opener.opening}
							onclick={() => opener.group(group)}
							data-testid="team-open-group"
						>
							<i aria-hidden="true" class="ph-duotone ph-users-four"></i>
							{teamInboxName(inbox)}
						</button>
					</li>
				{/if}
			{/each}
		</ul>
	{/if}
{/snippet}

<ChatWorkspace
	chats={listed.chats}
	{selectedId}
	{onSelect}
	showInbox={inboxes.length > 1 && !filter?.inbox}
	{paperId}
	{onPaperSent}
	{groupsClosed}
	fill
>
	{#snippet listHeader()}
		<ChatListHeader title={m.chatChats()} {onNew}>
			{#snippet actions()}
				<MarkGroupsReadButton {conferenceId} unread={unreadInGroups(chats)} />
				<a
					href={resolve('my-account/notifications')}
					class="btn btn-ghost btn-sm btn-square"
					title={m.chatTeamNotificationsLink()}
					aria-label={m.chatTeamNotificationsLink()}
					data-testid="team-notifications-link"
					data-tour="team.messages.notifications"
				>
					<i aria-hidden="true" class="ph-duotone ph-bell text-lg"></i>
				</a>
			{/snippet}
			{#if reported}
				<a
					href={resolve(`dashboard/${conferenceId}/team/messages?view=reports`)}
					class="bg-error/10 text-error hover:bg-error/20 flex items-center gap-2 rounded-box px-3 py-2 text-sm font-medium transition-colors"
					data-testid="team-reports-banner"
					data-tour="team.messages.reports"
				>
					<i aria-hidden="true" class="ph-duotone ph-flag"></i>
					<span class="flex-1">{m.chatReportsWaiting({ count: reported })}</span>
					<i aria-hidden="true" class="ph-duotone ph-arrow-right"></i>
				</a>
			{/if}
			{#if inboxes.length > 1}
				<InboxFilter {groups} selected={selectedInbox} onSelect={onInbox} {unreadOf} />
			{/if}
			<StatusFilterChips selected={statusFilter} onSelect={(filter) => (statusFilter = filter)} />
			{#if listed.archived > 0 || showArchive}
				<ArchiveToggle shown={showArchive} count={listed.archived} onToggle={onArchive} />
			{/if}
		</ChatListHeader>
	{/snippet}
	{#snippet emptyList()}
		<div class="text-base-content/60 flex flex-col items-center gap-3 px-4 py-10 text-center">
			<i aria-hidden="true" class="ph-duotone ph-tray text-4xl"></i>
			<p>
				{statusFilter !== 'ALL'
					? m.chatStatusFilterEmpty()
					: listed.archived > 0
						? m.chatInboxAllArchived()
						: m.chatInboxEmpty()}
			</p>
			{@render groupButtons()}
		</div>
	{/snippet}
	{#snippet noSelection()}
		<div
			class="text-base-content/60 flex h-full flex-col items-center justify-center gap-3 p-8 text-center"
		>
			<i aria-hidden="true" class="ph-duotone ph-chats-circle text-primary text-5xl"></i>
			<p class="max-w-sm">{m.chatSelectPrompt()}</p>
			<p class="flex max-w-sm items-start gap-2 text-sm">
				<i aria-hidden="true" class="ph-duotone ph-identification-badge mt-0.5"></i>
				{m.chatTeamAnswerHint()}
			</p>
			{#if shownGroups.length > 0}
				<p class="mt-2 text-sm font-medium">{m.chatOpenGroup()}</p>
				{@render groupButtons()}
			{/if}
		</div>
	{/snippet}
</ChatWorkspace>
