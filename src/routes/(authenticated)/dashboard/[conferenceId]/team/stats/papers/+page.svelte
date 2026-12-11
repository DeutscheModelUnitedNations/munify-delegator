<script lang="ts">
	import { untrack } from 'svelte';
	import StatsTopicPage from '../StatsTopicPage.svelte';
	import PaperStats from '../widgets/PaperStats.svelte';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();
	const conferenceId = untrack(() => params.conferenceId);
</script>

<StatsTopicPage topic="papers" chapters={{ progress, committees }} />

{#snippet progress()}
	<PaperStats {conferenceId} part="summary" />
{/snippet}
{#snippet committees()}
	<PaperStats {conferenceId} part="committees" />
{/snippet}
