<script lang="ts">
	import { untrack } from 'svelte';
	import StatsTopicPage from '../StatsTopicPage.svelte';
	import MessageCounts from '../widgets/MessageCounts.svelte';
	import MessageTimeline from '../widgets/MessageTimeline.svelte';
	import MessageReach from '../widgets/MessageReach.svelte';
	import MessageNetwork from '../widgets/MessageNetwork.svelte';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();
	const conferenceId = untrack(() => params.conferenceId);
</script>

<StatsTopicPage topic="messages" chapters={{ volume, timing, answers, network }} />

{#snippet volume()}
	<MessageCounts {conferenceId} />
{/snippet}
{#snippet timing()}
	<MessageTimeline {conferenceId} />
{/snippet}
{#snippet answers()}
	<MessageReach {conferenceId} />
{/snippet}
{#snippet network()}
	<MessageNetwork {conferenceId} />
{/snippet}
