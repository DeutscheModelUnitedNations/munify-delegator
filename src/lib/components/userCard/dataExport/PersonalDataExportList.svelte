<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import PersonalDataExportItem from './PersonalDataExportItem.svelte';

	/** The person's data exports, live: status, who asked, until when, and the download. */
	interface Props {
		userId: string;
	}

	let { userId }: Props = $props();

	const exports = $derived(
		await client.liveQuery.personalDataExports({
			__args: { userId },
			createdAt: true,
			locale: true,
			status: true,
			expiresAt: true,
			downloadedAt: true,
			requestedByName: true
		})
	);
</script>

<h3 class="font-semibold">{m.dataExportHistory()}</h3>
{#if exports.length === 0}
	<p class="text-base-content/70 text-sm">{m.dataExportNone()}</p>
{:else}
	<ul class="flex flex-col gap-2" data-testid="data-export-list">
		{#each exports as item (item.id)}
			<PersonalDataExportItem
				id={item.id}
				status={item.status}
				locale={item.locale}
				createdAt={item.createdAt}
				expiresAt={item.expiresAt}
				downloadedAt={item.downloadedAt}
				requestedByName={item.requestedByName}
			/>
		{/each}
	</ul>
{/if}
