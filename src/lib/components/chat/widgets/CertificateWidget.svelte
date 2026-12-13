<!--
	@component
	The certificate: for the participant a button that downloads it right away, or why it cannot
	be had yet; and where it is on their dashboard. The team sees whether it is there for them, as
	far as it reads the participant's attendance, but never downloads it from here.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { client } from '#lib/api/rumbleClient/client';
	import { downloadOwnCertificate, fetchOwnCertificate } from '#lib/certificates/ownCertificate';
	import { m } from '#lib/paraglide/messages';
	import WidgetAction from './WidgetAction.svelte';
	import WidgetFindIt from './WidgetFindIt.svelte';
	import WidgetPrivate from './WidgetPrivate.svelte';
	import type { WidgetContext } from './widgetContext';

	let { conferenceId, participantId, live }: WidgetContext = $props();

	const [conference, rows] = $derived(
		await Promise.all([
			client.liveQuery.conference({ __args: { id: conferenceId }, certificateFile: { url: true } }),
			participantId
				? client.liveQuery.conferenceParticipants({
						__args: { where: { id: { eq: participantId } } },
						didAttend: true,
						userId: true
					})
				: []
		])
	);
	const row = $derived(rows.at(0));
	const state = $derived(
		!conference.certificateFile?.url ? 'NO_TEMPLATE' : row?.didAttend ? 'READY' : 'NOT_ATTENDED'
	);

	let downloading = $state(false);
	async function download() {
		if (!row) return;
		downloading = true;
		try {
			const own = await fetchOwnCertificate({ conferenceId, userId: row.userId });
			await downloadOwnCertificate({ own, userId: row.userId });
		} finally {
			downloading = false;
		}
	}
</script>

{#if !row}
	<WidgetPrivate />
{:else if state === 'READY'}
	<p class="flex items-center gap-2 text-sm">
		<i aria-hidden="true" class="ph-duotone ph-seal-check text-success text-lg"></i>
		{m.chatWidgetCertificateReady()}
	</p>
{:else}
	<p class="flex items-start gap-2 text-sm" data-testid="chat-widget-certificate-missing">
		<i aria-hidden="true" class="ph-duotone ph-hourglass-medium text-warning mt-0.5 text-lg"></i>
		{state === 'NO_TEMPLATE'
			? m.certificateNotYetAvailable()
			: m.certificateDescriptionNotAttended()}
	</p>
{/if}
<WidgetFindIt path={m.chatWidgetPathCertificate()} />
<div class="flex flex-wrap gap-2">
	{#if !row || state === 'READY'}
		<WidgetAction
			live={live && !!row}
			primary
			icon="download-simple"
			label={m.downloadCertificate()}
			onclick={download}
			busy={downloading}
		/>
	{/if}
	<WidgetAction
		{live}
		icon="house"
		label={m.chatWidgetToDashboard()}
		href={resolve(`dashboard/${conferenceId}`)}
	/>
</div>
