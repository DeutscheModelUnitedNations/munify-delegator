<!--
	@component
	Puts a team chat away into the archive of its inbox, or takes it out again, for everybody
	answering the inbox. An archived chat comes back by itself with its next message.
-->
<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { errorToastMessage } from '#lib/utils/toast';

	interface Props {
		chatId: string;
		archived: boolean;
		/** Called once the chat is put away: it leaves the list, so whoever shows it closes it */
		onArchived?: () => void;
		/** Shows its label beside the icon (where the end of a chat suggests it) */
		withLabel?: boolean;
	}

	let { chatId, archived, onArchived, withLabel = false }: Props = $props();

	const label = $derived(archived ? m.chatUnarchive() : m.chatArchive());

	async function toggle() {
		const archive = !archived;
		const promise = Promise.resolve(
			client.mutate.setChatArchived({ __args: { chatId, archived: archive } })
		);
		toast.promise(promise, {
			loading: m.chatSaving(),
			success: archive ? m.chatArchivedDone() : m.chatUnarchivedDone(),
			error: errorToastMessage
		});
		await promise;
		if (archive) onArchived?.();
	}
</script>

<button
	type="button"
	class={['btn btn-sm', withLabel ? 'btn-outline gap-1.5' : 'btn-ghost btn-square']}
	aria-label={withLabel ? undefined : label}
	title={label}
	aria-pressed={withLabel ? undefined : archived}
	onclick={toggle}
	data-testid={withLabel ? 'chat-archive-suggested' : 'chat-archive'}
>
	<i aria-hidden="true" class={archived ? 'ph-fill ph-archive' : 'ph-duotone ph-archive'}></i>
	{#if withLabel}{label}{/if}
</button>
