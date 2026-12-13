<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';

	/**
	 * The join code of one delegation, for the members menu. Fetched here, when the menu opens, and
	 * not by the seats lists: `entryCode` is masked for readers who may not hand it out, and a masked
	 * non-null column selected in a list fails the whole list (#847).
	 */
	interface Props {
		delegationId: string;
	}

	let { delegationId }: Props = $props();

	const delegation = $derived(
		await client.liveQuery.delegation({ __args: { id: delegationId }, entryCode: true })
	);
</script>

<span class="font-mono">{delegation.entryCode}</span>
