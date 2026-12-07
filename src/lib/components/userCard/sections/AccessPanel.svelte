<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import Section from '../ui/Section.svelte';
	import AccessRows from './AccessRows.svelte';
	import CertificateSection from './CertificateSection.svelte';

	/** The person at the conference: whether they took part, and the certificate. Their cards are `CardsPanel`. */
	interface Props {
		userId: string;
		conferenceId: string;
	}

	let { userId, conferenceId }: Props = $props();
</script>

<Section icon="door-open" title={m.userCardOnSite()}>
	<AccessRows {userId} {conferenceId} />
	<CertificateSection {userId} {conferenceId} />
</Section>
