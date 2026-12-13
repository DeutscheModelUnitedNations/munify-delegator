<!--
	@component
	The end of a team inbox's chat, for whoever answers it: where the chat stands for the inbox (who
	said it, when, whether something came since) and the buttons that say it on purpose. Opening a
	chat reads nothing; one of these, an answer or the archive does, for everybody holding the inbox.
	Once the chat is finished or answered it suggests the archive.
-->
<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { client } from '#lib/api/rumbleClient/client';
	import {
		HAND_SET_TEAM_STATUSES,
		suggestsArchive,
		type ChatTeamStatus,
		type HandSetTeamStatus
	} from '#lib/helpers/chat';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { errorToastMessage } from '#lib/utils/toast';
	import ChatArchiveButton from './ChatArchiveButton.svelte';
	import { TEAM_STATUS_ICON, teamStatusLabel } from './readState';

	interface Props {
		chat: {
			id: string;
			teamStatus?: ChatTeamStatus | null;
			teamStatusAt?: Date | string | null;
			teamStatusByName?: string | null;
			unreadCount: number;
			archived: boolean;
		};
		/** Called once the chat is put away, so whoever shows it closes it */
		onArchived?: () => void;
	}

	let { chat, onArchived }: Props = $props();

	const status = $derived(chat.teamStatus ?? null);
	const unread = $derived(chat.unreadCount > 0);
	const statusLine = $derived(
		status
			? m.chatTeamStatusBy({
					status: teamStatusLabel(status),
					name: chat.teamStatusByName ?? '–',
					time: chat.teamStatusAt
						? new Date(chat.teamStatusAt).toLocaleString(getLocale(), {
								dateStyle: 'medium',
								timeStyle: 'short'
							})
						: ''
				})
			: null
	);

	const HINT: Record<HandSetTeamStatus, () => string> = {
		SEEN: m.chatTeamStatusSeenHint,
		IN_PROGRESS: m.chatTeamStatusInProgressHint,
		DONE: m.chatTeamStatusDoneHint
	};

	let saving = $state(false);
	async function setStatus(next: HandSetTeamStatus) {
		saving = true;
		const promise = Promise.resolve(
			client.mutate.setChatTeamStatus({ __args: { chatId: chat.id, status: next } })
		);
		toast.promise(promise, {
			loading: m.chatSaving(),
			success: m.chatTeamStatusSaved(),
			error: errorToastMessage
		});
		try {
			await promise;
		} catch {
			// the toast said it
		} finally {
			saving = false;
		}
	}
</script>

<div
	class={[
		'mt-4 flex flex-col items-center gap-2 rounded-box border px-4 py-3 text-sm',
		unread ? 'border-primary/50 bg-primary/5' : 'border-base-content/10 bg-base-200/60'
	]}
	data-testid="chat-team-status"
	data-status={status ?? 'NONE'}
	data-tour="chat.status"
>
	<p class="text-base-content/70 flex flex-wrap items-center justify-center gap-x-2 text-center">
		{#if status && statusLine}
			<span class="flex items-center gap-1.5" data-testid="chat-team-status-line">
				<i aria-hidden="true" class="ph-duotone ph-{TEAM_STATUS_ICON[status]}"></i>
				{statusLine}
			</span>
			{#if unread}
				<span class="text-primary font-medium">{m.chatTeamStatusNewSince()}</span>
			{/if}
		{:else}
			{m.chatTeamStatusNone()}
		{/if}
	</p>
	<div
		class="flex flex-wrap justify-center gap-2"
		role="group"
		aria-label={m.chatTeamStatusGroupLabel()}
	>
		{#each HAND_SET_TEAM_STATUSES as option (option)}
			{@const current = status === option && !unread}
			<button
				type="button"
				class={['btn btn-sm gap-1.5', current ? 'btn-primary' : 'btn-outline']}
				aria-pressed={current}
				title={HINT[option]()}
				disabled={saving}
				onclick={() => setStatus(option)}
				data-testid="chat-team-status-{option}"
			>
				<i
					aria-hidden="true"
					class={[current ? 'ph-fill' : 'ph-duotone', `ph-${TEAM_STATUS_ICON[option]}`]}
				></i>
				{teamStatusLabel(option)}
			</button>
		{/each}
	</div>
	{#if suggestsArchive( { teamStatus: status, unreadCount: chat.unreadCount, archived: chat.archived } )}
		<div class="flex items-center gap-2" data-testid="chat-suggest-archive">
			<span class="text-base-content/70">{m.chatSuggestArchive()}</span>
			<ChatArchiveButton chatId={chat.id} archived={false} {onArchived} withLabel />
		</div>
	{/if}
</div>
