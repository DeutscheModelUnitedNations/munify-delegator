<!--
	@component
	Marks every group the caller is in as read at once (a delegation's, a committee's or custom
	role's, the team's groups too), so a busy group need not be opened message by message. Shown
	while something in them is unread.
-->
<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { errorToastMessage } from '#lib/utils/toast';

	interface Props {
		conferenceId: string;
		/** How much in the caller's groups is unread */
		unread: number;
	}

	let { conferenceId, unread }: Props = $props();

	let marking = $state(false);
	async function markAll() {
		marking = true;
		const promise = Promise.resolve(client.mutate.markGroupChatsRead({ __args: { conferenceId } }));
		toast.promise(promise, {
			loading: m.chatSaving(),
			success: m.chatAllGroupsMarkedRead(),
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

{#if unread > 0}
	<button
		type="button"
		class="btn btn-ghost btn-sm btn-square"
		aria-label={m.chatMarkAllGroupsRead()}
		title={m.chatMarkAllGroupsRead()}
		disabled={marking}
		onclick={markAll}
		data-testid="chat-mark-groups-read"
	>
		<i aria-hidden="true" class="ph-duotone ph-checks text-lg"></i>
	</button>
{/if}
