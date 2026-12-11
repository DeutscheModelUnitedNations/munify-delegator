<script lang="ts">
	import { untrack } from 'svelte';
	import StatsTopicPage from '../StatsTopicPage.svelte';
	import PostalPaymentProgress from '../widgets/PostalPaymentProgress.svelte';
	import PaymentTransfers from '../widgets/PaymentTransfers.svelte';
	import PostalShipments from '../widgets/PostalShipments.svelte';
	import DietMatrix from '../widgets/DietMatrix.svelte';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();
	const conferenceId = untrack(() => params.conferenceId);
</script>

<StatsTopicPage topic="organisation" chapters={{ completion, payments, post, diet }} />

{#snippet completion()}
	<PostalPaymentProgress {conferenceId} />
{/snippet}
{#snippet payments()}
	<PaymentTransfers {conferenceId} />
{/snippet}
{#snippet post()}
	<PostalShipments {conferenceId} />
{/snippet}
{#snippet diet()}
	<DietMatrix {conferenceId} />
{/snippet}
