<script lang="ts">
	import { untrack } from 'svelte';
	import type { PageProps } from './$types';
	import WeightsForm from './WeightsForm.svelte';

	let { params }: PageProps = $props();
	const conferenceId = untrack(() => params.conferenceId);
</script>

{#key conferenceId}
	<WeightsForm {conferenceId} />
{/key}
