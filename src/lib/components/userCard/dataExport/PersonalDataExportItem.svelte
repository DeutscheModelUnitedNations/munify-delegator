<script lang="ts">
	import { toast } from 'svelte-sonner';
	import type { PersonaldataexportstatusEnum } from '#lib/api/rumbleClient/client';
	import { client } from '#lib/api/rumbleClient/client';
	import { asText } from '#lib/api/queryHelpers';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { errorToastMessage } from '#lib/utils/toast';
	import { exportStatusBadge } from './exportStatus';

	/** One data export: its status, who asked when, until when it is there, and its download. */
	interface Props {
		id: string;
		status: PersonaldataexportstatusEnum;
		locale: string;
		createdAt: Date;
		expiresAt: Date | null;
		downloadedAt: Date | null;
		requestedByName: string | null;
	}

	let { id, status, locale, createdAt, expiresAt, downloadedAt, requestedByName }: Props = $props();

	const badge = $derived(exportStatusBadge(status));
	const formatDate = (date: Date) =>
		date.toLocaleString(getLocale(), { dateStyle: 'medium', timeStyle: 'short' });
	const notes = $derived(
		[
			status === 'READY' && expiresAt ? m.dataExportExpires({ date: formatDate(expiresAt) }) : '',
			downloadedAt ? m.dataExportDownloaded({ date: formatDate(downloadedAt) }) : ''
		].filter(Boolean)
	);

	let downloading = $state(false);
	const download = async () => {
		downloading = true;
		try {
			const url = asText(await client.mutate.personalDataExportDownloadUrl({ __args: { id } }));
			window.location.assign(url);
		} catch (error) {
			toast.error(errorToastMessage(error));
		} finally {
			downloading = false;
		}
	};
</script>

<li class="bg-base-200 rounded-box flex flex-wrap items-center gap-x-3 gap-y-1 p-3 text-sm">
	<span class="badge {badge.className}">
		{#if badge.busy}
			<span class="loading loading-spinner loading-xs" aria-hidden="true"></span>
		{/if}
		{badge.label()}
	</span>
	<span class="badge badge-ghost uppercase">{locale}</span>
	<span class="min-w-0 grow">
		{m.dataExportRequestedBy({
			name: requestedByName ?? m.dataExportUnknownRequester(),
			date: formatDate(createdAt)
		})}
		{#each notes as note (note)}
			<br />
			<span class="text-base-content/70">{note}</span>
		{/each}
	</span>
	{#if status === 'READY'}
		<button class="btn btn-primary btn-sm" disabled={downloading} onclick={download}>
			<i
				aria-hidden="true"
				class="ph-duotone {downloading ? 'ph-spinner-gap animate-spin' : 'ph-download-simple'}"
			></i>
			{m.dataExportDownload()}
		</button>
	{/if}
</li>
