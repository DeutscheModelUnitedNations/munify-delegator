<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import Row from '../ui/Row.svelte';
	import {
		changeParticipantStatus,
		fetchParticipantStatus,
		type StatusChange
	} from '../tabs/participantStatus';

	/** Whether the person took part in the conference, as a row of a `Section`. */
	interface Props {
		userId: string;
		conferenceId: string;
	}

	let { userId, conferenceId }: Props = $props();

	const statuses = $derived(await fetchParticipantStatus({ userId, conferenceId }));
	const status = $derived(statuses.at(0));
	const statusId = $derived(status?.id);
	const didAttend = $derived(status?.didAttend ?? false);

	const change = (input: StatusChange) =>
		changeParticipantStatus({ target: { id: statusId, conferenceId, userId }, input });
</script>

<!-- The state says what it is about: no label above it -->
<Row
	icon="calendar-check"
	title={didAttend ? m.userCardParticipated() : m.userCardNotParticipated()}
>
	{#snippet actions()}
		<input
			type="checkbox"
			class="toggle toggle-success"
			aria-label={m.userCardParticipated()}
			checked={didAttend}
			onchange={() => change({ didAttend: !didAttend })}
		/>
	{/snippet}
</Row>
