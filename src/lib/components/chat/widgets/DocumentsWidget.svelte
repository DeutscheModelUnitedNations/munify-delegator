<!--
	@component
	Which application documents the participant has signed and what is missing (the guardian sheet
	and its way back by post among them), and the way to the documents page, which guides through
	signing: the card leads to its start, never into a step.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { client } from '#lib/api/rumbleClient/client';
	import StatusChecklist from '#lib/components/dashboard/StatusChecklist.svelte';
	import { documentChecklist } from '#lib/components/dashboard/documentChecklist';
	import { m } from '#lib/paraglide/messages';
	import WidgetAction from './WidgetAction.svelte';
	import WidgetFindIt from './WidgetFindIt.svelte';
	import WidgetPrivate from './WidgetPrivate.svelte';
	import type { WidgetContext } from './widgetContext';

	let { conferenceId, participantId, live }: WidgetContext = $props();

	const [conference, statuses, documents] = $derived(
		await Promise.all([
			client.liveQuery.conference({ __args: { id: conferenceId }, unlockDocuments: true }),
			// everybody's for the team (all of it reads them), otherwise the caller's own
			participantId
				? client.liveQuery.documentStatuses({
						__args: { conferenceId, participantIds: [participantId] },
						documentId: true,
						status: true
					})
				: [],
			client.liveQuery.conferenceDocuments({ __args: { conferenceId }, title: true })
		])
	);
	const steps = $derived(
		documentChecklist({
			unlocked: conference.unlockDocuments,
			entries: statuses,
			titleOf: (id) => documents.find((document) => document.id === id)?.title
		})
	);
</script>

{#if participantId}
	<StatusChecklist {steps} legend={false} />
{:else}
	<WidgetPrivate />
{/if}
<WidgetFindIt path={m.chatWidgetPathDocuments()} />
<div class="flex flex-wrap gap-2">
	<WidgetAction
		{live}
		primary
		icon="signature"
		label={m.chatWidgetToDocuments()}
		href={resolve(`dashboard/${conferenceId}/documents`)}
	/>
</div>
