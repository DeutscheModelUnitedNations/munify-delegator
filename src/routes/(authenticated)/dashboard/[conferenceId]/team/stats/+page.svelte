<script lang="ts">
	import { untrack } from 'svelte';
	import DaysUntil from './widgets/DaysUntil.svelte';
	import AppliedChartAndStats from './widgets/AppliedChartAndStats.svelte';
	import AgeChart from './widgets/AgeChart.svelte';
	import Filter from './widgets/Filter.svelte';
	import DistributionChart from './widgets/DistributionChart.svelte';
	import IndividualRoles from './widgets/IndividualRoles.svelte';
	import DietMatrix from './widgets/DietMatrix.svelte';
	import GenderMatrix from './widgets/GenderMatrix.svelte';
	import RoleStats from './widgets/RoleStats.svelte';
	import CommitteeFillRates from './widgets/CommitteeFillRates.svelte';
	import RoleWishes from './widgets/RoleWishes.svelte';
	import RolePopularity from './widgets/RolePopularity.svelte';
	import RegistrationTimeline from './widgets/RegistrationTimeline.svelte';
	import NationalityChart from './widgets/NationalityChart.svelte';
	import SchoolStats from './widgets/SchoolStats.svelte';
	import WaitingListStats from './widgets/WaitingListStats.svelte';
	import SupervisorStats from './widgets/SupervisorStats.svelte';
	import PostalPaymentProgress from './widgets/PostalPaymentProgress.svelte';
	import PostalShipments from './widgets/PostalShipments.svelte';
	import PaymentTransfers from './widgets/PaymentTransfers.svelte';
	import PaperStats from './widgets/PaperStats.svelte';
	import MessageCounts from './widgets/MessageCounts.svelte';
	import MessageTimeline from './widgets/MessageTimeline.svelte';
	import MessageReach from './widgets/MessageReach.svelte';
	import MessageNetwork from './widgets/MessageNetwork.svelte';
	import Maps from './widgets/Maps.svelte';
	import HistoryComparison from './widgets/HistoryComparison.svelte';
	import type { PageProps } from './$types';
	import { fade } from 'svelte/transition';

	let { params }: PageProps = $props();
	const conferenceId = untrack(() => params.conferenceId);

	// Every widget fetches the statistics it renders, with the filter as part of its query, so a
	// filter change refetches them all; `$effect.pending()` reports that refetch. They use `query`,
	// not `liveQuery`: the statistics come from materialized views, which no mutation publishes to.
	const isLoading = $derived($effect.pending() > 0);
</script>

<div class="grid grid-cols-2 gap-3 md:grid-cols-12 relative">
	<!-- Loading overlay -->
	{#if isLoading}
		<div
			class="absolute inset-0 bg-base-100/50 z-10 flex items-center justify-center rounded-box"
			transition:fade={{ duration: 150 }}
		>
			<span class="loading loading-spinner loading-lg text-primary"></span>
		</div>
	{/if}

	<Filter {conferenceId} />
	<DaysUntil {conferenceId} />

	<AppliedChartAndStats {conferenceId} />

	<RoleStats {conferenceId} />

	<SupervisorStats {conferenceId} />
	<WaitingListStats {conferenceId} />
	<DistributionChart {conferenceId} />

	<IndividualRoles {conferenceId} />

	<RoleWishes {conferenceId} />

	<RolePopularity {conferenceId} />

	<PostalPaymentProgress {conferenceId} />
	<PostalShipments {conferenceId} />
	<PaymentTransfers {conferenceId} />

	<CommitteeFillRates {conferenceId} />

	<PaperStats {conferenceId} />

	<MessageCounts {conferenceId} />
	<MessageTimeline {conferenceId} />
	<MessageReach {conferenceId} />
	<MessageNetwork {conferenceId} />

	<RegistrationTimeline {conferenceId} />

	<AgeChart {conferenceId} />

	<NationalityChart {conferenceId} />
	<SchoolStats {conferenceId} />

	<!-- Row 9: Diet and Gender Matrix -->
	<DietMatrix {conferenceId} />
	<GenderMatrix {conferenceId} />

	<!-- Row 10: Map -->
	<Maps {conferenceId} />

	<!-- Row 11: History Comparison (Full width) -->
	<HistoryComparison {conferenceId} />
</div>
