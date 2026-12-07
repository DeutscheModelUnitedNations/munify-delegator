<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { downloadCertificateFor } from '#lib/api/downloadCertificate';
	import Row from '../ui/Row.svelte';
	import { fetchParticipantStatus } from '../tabs/participantStatus';

	/** The person's participation certificate as a list row, generated when it is asked for. */
	interface Props {
		userId: string;
		conferenceId: string;
	}

	let { userId, conferenceId }: Props = $props();

	// The API issues one only to who took part
	const statuses = $derived(await fetchParticipantStatus({ userId, conferenceId }));
	const didAttend = $derived(statuses.at(0)?.didAttend ?? false);

	let downloading = $state(false);

	async function download() {
		downloading = true;
		try {
			await downloadCertificateFor({ conferenceId, userId });
		} finally {
			downloading = false;
		}
	}
</script>

<!-- One thing either way: the download, or why there is none yet. The title is only read out,
     since both say what they are about -->
<Row icon="certificate" title={m.certificate()} titleHidden>
	{#if didAttend}
		<button
			type="button"
			class="link link-hover text-primary inline-flex items-center gap-1.5"
			disabled={downloading}
			onclick={download}
		>
			<i
				aria-hidden="true"
				class={downloading ? 'loading loading-spinner loading-xs' : 'ph-duotone ph-download-simple'}
			></i>
			{m.downloadCertificate()}
		</button>
	{:else}
		<span class="text-base-content/60">{m.userCardCertificateNeedsParticipation()}</span>
	{/if}
</Row>
