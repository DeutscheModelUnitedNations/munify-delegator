<script lang="ts">
	import { untrack } from 'svelte';
	import { logger } from '#lib/logger';
	import { resolve } from '$app/paths';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import SurveyResults from './SurveyResults.svelte';
	import SurveyDetailsCard from './SurveyDetailsCard.svelte';
	import SurveyOptionsEditor from './SurveyOptionsEditor.svelte';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();
	const conferenceId = untrack(() => params.conferenceId);
	const surveyId = untrack(() => params.surveyId);

	// Only the header; each tab fetches what it shows.
	const survey = $derived(
		await client.liveQuery.surveyQuestion({
			__args: { id: surveyId },
			id: true,
			title: true,
			draft: true,
			hidden: true
		})
	);

	// Tab state
	type SurveyTab = 'settings' | 'results';
	let activeTab = $state<SurveyTab>('results');

	const toggleDraft = async () => {
		if (!survey) return;
		try {
			await client.mutate.updateSurveyQuestion({
				__args: { id: survey.id, draft: !survey.draft },
				id: true
			});
		} catch (error) {
			logger.error('Failed to toggle draft status', error);
		}
	};

	const toggleHidden = async () => {
		if (!survey) return;
		try {
			await client.mutate.updateSurveyQuestion({
				__args: { id: survey.id, hidden: !survey.hidden },
				id: true
			});
		} catch (error) {
			logger.error('Failed to toggle hidden status', error);
		}
	};
</script>

<div class="flex w-full flex-col gap-6 py-4 sm:px-4">
	<header
		class="flex flex-col gap-3 border-b border-base-300 pb-4 md:flex-row md:items-center md:justify-between"
	>
		<div class="flex min-w-0 items-center gap-3">
			<a
				class="btn btn-square btn-ghost btn-sm"
				href={resolve(`dashboard/${conferenceId}/team/survey`)}
				title={m.survey()}
				aria-label={m.survey()}
			>
				<i aria-hidden="true" class="ph-duotone ph-arrow-left"></i>
			</a>
			<h2 class="min-w-0 text-xl font-bold break-words sm:truncate sm:text-2xl">{survey?.title}</h2>
			{#if survey?.hidden}
				<span class="badge badge-soft">
					<i aria-hidden="true" class="ph-duotone ph-archive"></i>
					{m.archivedSurvey()}
				</span>
			{/if}
		</div>
		{#if survey}
			<div class="flex flex-none flex-wrap gap-2" data-tour="team.surveyDetail.status">
				<button class="btn btn-ghost btn-sm" onclick={toggleDraft}>
					<i
						aria-hidden="true"
						class="ph-duotone {survey.draft ? 'ph-eye-slash text-warning' : 'ph-eye text-success'}"
					></i>
					{survey.draft ? m.surveyIsDraft() : m.surveyIsLive()}
				</button>
				<button class="btn btn-ghost btn-sm" onclick={toggleHidden}>
					<i aria-hidden="true" class="ph-duotone ph-archive"></i>
					{survey.hidden ? m.unarchiveSurvey() : m.archiveSurvey()}
				</button>
			</div>
		{/if}
	</header>

	<div role="tablist" class="tabs-border tabs" data-tour="team.surveyDetail.tabs">
		<button
			role="tab"
			class="tab gap-2"
			class:tab-active={activeTab === 'results'}
			aria-selected={activeTab === 'results'}
			onclick={() => (activeTab = 'results')}
		>
			<i aria-hidden="true" class="ph-duotone ph-chart-pie"></i>
			{m.surveyResults()}
		</button>
		<button
			role="tab"
			class="tab gap-2"
			class:tab-active={activeTab === 'settings'}
			aria-selected={activeTab === 'settings'}
			onclick={() => (activeTab = 'settings')}
		>
			<i aria-hidden="true" class="ph-duotone ph-gear"></i>
			{m.surveySettings()}
		</button>
	</div>

	{#if activeTab === 'results'}
		<SurveyResults {conferenceId} {surveyId} />
	{/if}

	{#if activeTab === 'settings'}
		<SurveyDetailsCard {conferenceId} {surveyId} />
		<SurveyOptionsEditor {surveyId} />
	{/if}
</div>
