<script lang="ts">
	import BackToDashboard from '#lib/components/BackToDashboard.svelte';
	import { m } from '#lib/paraglide/messages';
	import { getCurrentUser } from '#lib/state/currentUser.svelte.js';
	import { fetchMyParticipation } from '#lib/api/myConferenceParticipation';
	import { owesOwnFormalities } from '#lib/helpers/owesOwnFormalities';
	import type { PageProps } from './$types';
	import DocumentsFlow from './DocumentsFlow.svelte';
	import { resolve } from '$app/paths';

	let { params }: PageProps = $props();

	const conferenceId = $derived(params.conferenceId);
	const [currentUser, participation] = $derived(
		await Promise.all([getCurrentUser(), fetchMyParticipation(conferenceId)])
	);
	// A supervisor who does not attend in person signs nothing of their own
	const signs = $derived(owesOwnFormalities(participation?.supervisor));
	/** Resets of the documents in this visit: each starts the flow over. */
	let resets = $state(0);
</script>

<div class="mx-auto flex w-full max-w-4xl flex-col gap-6">
	<BackToDashboard {conferenceId} />
	<h1 class="text-2xl font-bold">{m.documentsTitle()}</h1>

	{#if signs}
		{#key `${conferenceId}-${resets}`}
			<DocumentsFlow
				userId={currentUser.sub}
				{conferenceId}
				canMessage={!participation?.supervisor}
				onReset={() => (resets += 1)}
			/>
		{/key}
	{:else}
		<div role="status" class="alert alert-info alert-soft">
			<i aria-hidden="true" class="ph-duotone ph-info text-xl"></i>
			<span>{m.documentsNotNeededSupervisor()}</span>
		</div>
	{/if}

	{#if participation?.supervisor}
		<a
			class="alert alert-soft hover:bg-base-300"
			href={resolve('/(authenticated)/dashboard/[conferenceId]/student-documents', {
				conferenceId
			})}
		>
			<i aria-hidden="true" class="ph-duotone ph-student text-xl"></i>
			<span>{m.studentDocumentsPointer()}</span>
			<i aria-hidden="true" class="ph-bold ph-arrow-right"></i>
		</a>
	{/if}
</div>
