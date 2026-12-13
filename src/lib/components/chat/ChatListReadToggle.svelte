<!--
	@component
	Marks a chat of the list read or unread without opening it, as messengers do: shown over the
	corner of the chat while it is pointed at or the button is reached by keyboard. For the caller's
	own chats and groups (`marksReadInList`); an inbox's chat gets its status in the thread.
-->
<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { errorToastMessage } from '#lib/utils/toast';
	import { markChatUnread } from './markUnread';

	interface Props {
		chatId: string;
		unread: boolean;
	}

	let { chatId, unread }: Props = $props();

	const label = $derived(unread ? m.chatMarkRead() : m.chatMarkUnread());

	async function markRead() {
		const promise = Promise.resolve(client.mutate.markChatRead({ __args: { chatId } }));
		toast.promise(promise, {
			loading: m.chatSaving(),
			success: m.chatMarkedRead(),
			error: errorToastMessage
		});
		await promise.catch(() => false);
	}

	const toggle = () => (unread ? markRead() : markChatUnread({ chatId }));
</script>

<button
	type="button"
	class="btn btn-xs btn-square bg-base-100 pointer-events-none absolute top-1.5 right-1.5 opacity-0 shadow-sm group-hover/item:pointer-events-auto group-hover/item:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100"
	aria-label={label}
	title={label}
	onclick={toggle}
	data-testid="chat-list-read-toggle"
>
	<i aria-hidden="true" class={['ph-duotone', unread ? 'ph-check' : 'ph-envelope-simple']}></i>
</button>
