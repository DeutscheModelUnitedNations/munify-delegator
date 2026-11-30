<script lang="ts">
	import CountryComparison from './CountryComparison.svelte';
	import LoadingBoundary from './LoadingBoundary.svelte';

	/** Comparing countries in a boundary of its own, so its loading holds up nothing around it */
	let {
		conferenceId,
		countryCode,
		roleId
	}: { conferenceId: string; countryCode: string | undefined; roleId: string | undefined } =
		$props();
</script>

<LoadingBoundary what="the country comparison" browserOnly>
	<CountryComparison {conferenceId} {countryCode} {roleId} />
</LoadingBoundary>
