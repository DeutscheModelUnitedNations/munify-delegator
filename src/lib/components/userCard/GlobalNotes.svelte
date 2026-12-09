<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';
	import Modal from '#lib/components/Modal.svelte';
	import { m } from '#lib/paraglide/messages';
	import { errorToastMessage } from '#lib/utils/toast';
	import { toast } from 'svelte-sonner';
	import { untrack } from 'svelte';

	interface Props {
		globalNotes: string;
		open: boolean;
		id: string;
	}

	let { globalNotes, open = $bindable(false), id }: Props = $props();

	let value = $state('');

	// Start every edit from the stored note, without overwriting the text while it is being typed.
	$effect(() => {
		if (open) value = untrack(() => globalNotes);
	});

	const saveGlobalNotes = async () => {
		const promise = client.mutate.updateUsersGlobalNotes({
			__args: { id, globalNotes: value },
			id: true,
			globalNotes: true
		});
		toast.promise(promise, {
			success: m.saved(),
			error: errorToastMessage,
			loading: m.saving()
		});
		await promise;

		open = false;
	};
</script>

<Modal bind:open title={m.globalNotes()} wider>
	<p class="text-base-content/60 mb-2 text-sm">{m.globalNotesHint()}</p>
	<textarea class="textarea w-full" rows="16" bind:value></textarea>
	<button class="btn btn-primary mt-2" onclick={saveGlobalNotes}>
		<i aria-hidden="true" class="ph-fill ph-floppy-disk"></i>
		{m.save()}
	</button>
</Modal>
