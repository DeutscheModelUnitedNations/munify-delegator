<script lang="ts">
	import { untrack } from 'svelte';
	import StatsTopicPage from '../StatsTopicPage.svelte';
	import RoleWishes from '../widgets/RoleWishes.svelte';
	import IndividualRoles from '../widgets/IndividualRoles.svelte';
	import RolePopularity from '../widgets/RolePopularity.svelte';
	import RoleStats from '../widgets/RoleStats.svelte';
	import CommitteeFillRates from '../widgets/CommitteeFillRates.svelte';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();
	const conferenceId = untrack(() => params.conferenceId);
</script>

<StatsTopicPage topic="roles" chapters={{ wishes, popularity, assignment, committees }} />

{#snippet wishes()}
	<RoleWishes {conferenceId} />
	<IndividualRoles {conferenceId} />
{/snippet}
{#snippet popularity()}
	<RolePopularity {conferenceId} />
{/snippet}
{#snippet assignment()}
	<RoleStats {conferenceId} />
{/snippet}
{#snippet committees()}
	<CommitteeFillRates {conferenceId} />
{/snippet}
