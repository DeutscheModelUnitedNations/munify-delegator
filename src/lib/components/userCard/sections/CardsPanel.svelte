<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import AccessCardSection from '../AccessCardSection.svelte';
	import NsaCardSection from '../NsaCardSection.svelte';
	import Section from '../ui/Section.svelte';
	import {
		changeParticipantStatus,
		fetchParticipantStatus,
		notifyBadgeFound,
		type StatusChange
	} from '../tabs/participantStatus';

	/** The cards the person carries at the conference: the access card, and a non-state actor's card. */
	interface Props {
		userId: string;
		conferenceId: string;
	}

	let { userId, conferenceId }: Props = $props();

	const statuses = $derived(await fetchParticipantStatus({ userId, conferenceId }));
	const status = $derived(statuses.at(0));
	const statusId = $derived(status?.id);

	const change = (input: StatusChange) =>
		changeParticipantStatus({ target: { id: statusId, conferenceId, userId }, input });
</script>

<Section icon="identification-card" title={m.userCardAccessCard()}>
	<AccessCardSection
		accessCardId={status?.accessCardId}
		onSave={(accessCardId) => change({ accessCardId })}
		onNotifyFound={statusId ? () => notifyBadgeFound(statusId) : undefined}
	/>
	<NsaCardSection {userId} {conferenceId} />
</Section>
