<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { isFinished } from './exportStatus';

	/**
	 * Watches an export just asked for while the person's card is open, also after its modal was
	 * closed, and tells once it is ready or failed. Then `onDone` lets the caller drop the watcher.
	 */
	interface Props {
		userId: string;
		exportId: string;
		onDone: () => void;
	}

	let { userId, exportId, onDone }: Props = $props();

	const exports = $derived(
		await client.liveQuery.personalDataExports({ __args: { userId }, status: true })
	);
	const status = $derived(exports.find((item) => item.id === exportId)?.status);

	$effect(() => {
		if (!status || !isFinished(status)) return;
		if (status === 'READY') toast.success(m.dataExportReadyToast());
		if (status === 'FAILED') toast.error(m.dataExportFailedToast());
		// EXPIRED: it was ready while nobody watched, and is gone already; nothing to tell
		onDone();
	});
</script>
