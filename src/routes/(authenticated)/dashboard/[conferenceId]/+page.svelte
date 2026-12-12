<script lang="ts">
	import { untrack } from 'svelte';
	import type { PageProps } from './$types';
	import ConferenceOverview from './ConferenceOverview.svelte';

	let { params }: PageProps = $props();

	// Read once: the conference shell keys each page by its pathname, so switching conferences
	// mounts a new page. Read live, this one re-ran its queries for the next conference while it
	// was being torn down, and its widgets read results that were not there (#575).
	// Navigating away (to `/`), the shell can still create a page for the new pathname, handed the
	// next route's params without a `conferenceId`; that one renders nothing instead of sending
	// `conference(id:)` without an id (#815) or building links without it (#816).
	const conferenceId = untrack(() => params.conferenceId);
</script>

{#if conferenceId}
	<ConferenceOverview {conferenceId} />
{/if}
