<script lang="ts">
	import { untrack } from 'svelte';
	import StatsTopicPage from '../StatsTopicPage.svelte';
	import AppliedChartAndStats from '../widgets/AppliedChartAndStats.svelte';
	import RegistrationTimeline from '../widgets/RegistrationTimeline.svelte';
	import SeatComposition from '../widgets/SeatComposition.svelte';
	import WaitingListStats from '../widgets/WaitingListStats.svelte';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();
	const conferenceId = untrack(() => params.conferenceId);
</script>

<StatsTopicPage topic="registration" chapters={{ applications, timeline, waitingList }} />

{#snippet applications()}
	<SeatComposition {conferenceId} />
	<AppliedChartAndStats {conferenceId} />
{/snippet}
{#snippet timeline()}
	<RegistrationTimeline {conferenceId} />
{/snippet}
{#snippet waitingList()}
	<WaitingListStats {conferenceId} />
{/snippet}
