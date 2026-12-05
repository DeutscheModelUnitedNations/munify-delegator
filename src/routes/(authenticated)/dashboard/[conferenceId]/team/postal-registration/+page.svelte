<script lang="ts">
	import { untrack } from 'svelte';
	import { createPersistedState } from '#lib/state/persistedState.svelte.js';
	import LoadBoundary from '#lib/components/LoadBoundary.svelte';
	import PaperBatch from './PaperBatch.svelte';
	import PageScanner from './PageScanner.svelte';
	import PostalModeTabs from './PostalModeTabs.svelte';
	import { openingMode, type PostalMode } from './postalMode';
	import ShipmentsHint from './ShipmentsHint.svelte';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();
	// read once: under the team area's pathname-keyed boundary, `params` can be `{}` meanwhile
	const conferenceId = untrack(() => params.conferenceId);

	const storedMode = createPersistedState<unknown>({
		key: 'postalRegistrationMode',
		initial: 'files'
	});
	let mode = $state<PostalMode>(untrack(() => openingMode(storedMode.current)));

	function open(next: PostalMode) {
		mode = next;
		storedMode.current = next;
	}
</script>

<div class="flex w-full min-w-0 flex-col md:p-10">
	<PostalModeTabs {mode} onopen={open} />

	<!-- what the mailbox should bring, whichever way the post is worked through -->
	<div class="mb-4 empty:hidden">
		<LoadBoundary pendingClass="hidden">
			<ShipmentsHint {conferenceId} />
		</LoadBoundary>
	</div>

	{#if mode === 'pages'}
		<PageScanner {conferenceId} />
	{:else}
		<PaperBatch {conferenceId} />
	{/if}
</div>
