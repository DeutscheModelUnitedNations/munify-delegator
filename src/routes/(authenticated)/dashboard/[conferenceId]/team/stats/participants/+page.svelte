<script lang="ts">
	import { untrack } from 'svelte';
	import StatsTopicPage from '../StatsTopicPage.svelte';
	import DistributionChart from '../widgets/DistributionChart.svelte';
	import AgeChart from '../widgets/AgeChart.svelte';
	import GenderMatrix from '../widgets/GenderMatrix.svelte';
	import NationalityChart from '../widgets/NationalityChart.svelte';
	import Maps from '../widgets/Maps.svelte';
	import SchoolStats from '../widgets/SchoolStats.svelte';
	import SupervisorStats from '../widgets/SupervisorStats.svelte';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();
	const conferenceId = untrack(() => params.conferenceId);
</script>

<StatsTopicPage topic="participants" chapters={{ people, origin, schools }} />

{#snippet people()}
	<DistributionChart {conferenceId} />
	<AgeChart {conferenceId} />
	<GenderMatrix {conferenceId} />
{/snippet}
{#snippet origin()}
	<NationalityChart {conferenceId} />
	<Maps {conferenceId} />
{/snippet}
{#snippet schools()}
	<SchoolStats {conferenceId} />
	<SupervisorStats {conferenceId} />
{/snippet}
