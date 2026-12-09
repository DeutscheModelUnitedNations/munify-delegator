<script lang="ts">
	import BackToDashboard from '#lib/components/BackToDashboard.svelte';
	import { m } from '#lib/paraglide/messages';
	import { getCurrentUser } from '#lib/state/currentUser.svelte.js';
	import { fetchMyParticipation } from '#lib/api/myConferenceParticipation';
	import type { PageProps } from './$types';
	import StudentDocuments from './StudentDocuments.svelte';

	let { params }: PageProps = $props();

	const conferenceId = $derived(params.conferenceId);
	const [currentUser, participation] = $derived(
		await Promise.all([getCurrentUser(), fetchMyParticipation(conferenceId)])
	);
</script>

<div class="mx-auto flex w-full max-w-7xl flex-col gap-6">
	<BackToDashboard {conferenceId} />
	<h1 class="text-2xl font-bold">{m.studentDocumentsTitle()}</h1>

	{#if participation?.supervisor}
		{#key conferenceId}
			<StudentDocuments
				{conferenceId}
				userId={currentUser.sub}
				assignmentReleased={!!participation.conference?.assignmentReleased}
			/>
		{/key}
	{:else}
		<div role="status" class="alert alert-info alert-soft">
			<i aria-hidden="true" class="ph-duotone ph-info text-xl"></i>
			<span>{m.studentDocumentsOnlySupervisors()}</span>
		</div>
	{/if}
</div>
