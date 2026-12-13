<!--
	@component
	The status overview: every formal step of the participant with its state, as on their
	dashboard, each open one leading to its page. The team sees it where it reads the participant's
	row (participant care), the steps without their state otherwise.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { client } from '#lib/api/rumbleClient/client';
	import PersonalStatusSteps from '#lib/components/dashboard/PersonalStatusSteps.svelte';
	import { m } from '#lib/paraglide/messages';
	import WidgetAction from './WidgetAction.svelte';
	import WidgetFindIt from './WidgetFindIt.svelte';
	import WidgetPrivate from './WidgetPrivate.svelte';
	import type { WidgetContext } from './widgetContext';

	let { conferenceId, participantId, live }: WidgetContext = $props();

	// a list: a reader who may not read the row gets none rather than an error
	const rows = $derived(
		participantId
			? await client.liveQuery.conferenceParticipants({
					__args: { where: { id: { eq: participantId } } },
					paymentStatus: true,
					userId: true
				})
			: []
	);
	const row = $derived(rows.at(0));
</script>

{#if row}
	<PersonalStatusSteps
		{conferenceId}
		participantId={participantId ?? undefined}
		paymentStatus={row.paymentStatus}
		surveyUserId={row.userId}
		links={live}
		legend={false}
	/>
{:else}
	<WidgetPrivate />
{/if}
<WidgetFindIt path={m.chatWidgetPathDashboard()} />
<div class="flex flex-wrap gap-2">
	<WidgetAction
		{live}
		primary
		icon="house"
		label={m.chatWidgetToDashboard()}
		href={resolve(`dashboard/${conferenceId}`)}
	/>
</div>
