<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import DashboardSection from '#lib/components/dashboard/DashboardSection.svelte';
	import { downloadOwnCertificate, fetchOwnCertificate } from '#lib/certificates/ownCertificate';

	/** The participant's own certificate after the conference, once they attended. */
	interface Props {
		conferenceId: string | undefined;
		userId: string;
		didAttend: boolean;
	}

	let { conferenceId, userId, didAttend }: Props = $props();

	const own = $derived(
		conferenceId && userId ? await fetchOwnCertificate({ conferenceId, userId }) : undefined
	);
	const certificate = $derived(own?.certificate);

	const downloadPDF = () => downloadOwnCertificate({ own, userId });
</script>

<DashboardSection
	icon="certificate"
	title={m.certificate()}
	description={m.certificateDescription()}
>
	{#if certificate}
		{#if !certificate.templateUrl}
			<div class="alert alert-warning">
				<i aria-hidden="true" class="ph-fill ph-hourglass-medium"></i>
				<p>{m.certificateNotYetAvailable()}</p>
			</div>
		{:else if didAttend && userId && certificate.code}
			<button class="btn btn-primary self-start" onclick={downloadPDF}>
				<i aria-hidden="true" class="ph-fill ph-download-simple"></i>
				{m.downloadCertificate()}
			</button>
		{:else}
			<div class="alert alert-error">
				<i aria-hidden="true" class="ph-fill ph-user-minus"></i>
				<p>{m.certificateDescriptionNotAttended()}</p>
			</div>
		{/if}
	{:else}
		<div class="skeleton bg-base-200 h-16 w-full max-w-sm"></div>
	{/if}
</DashboardSection>
