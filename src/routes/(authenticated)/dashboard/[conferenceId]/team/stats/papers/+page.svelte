<script lang="ts">
	import { untrack } from 'svelte';
	import StatsTopicPage from '../StatsTopicPage.svelte';
	import PaperStats from '../widgets/PaperStats.svelte';
	import PaperCommitteeCounts from '../widgets/PaperCommitteeCounts.svelte';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();
	const conferenceId = untrack(() => params.conferenceId);
</script>

<StatsTopicPage topic="papers" chapters={{ progress, committees }} />

{#snippet progress()}
	<PaperStats {conferenceId} />
{/snippet}
{#snippet committees()}
	<PaperCommitteeCounts {conferenceId} />
{/snippet}
