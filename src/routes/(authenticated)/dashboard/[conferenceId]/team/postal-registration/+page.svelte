<script lang="ts">
	import { untrack } from 'svelte';
	import { queryParameters } from 'sveltekit-search-params';
	import { createPersistedState } from '#lib/state/persistedState.svelte.js';
	import { fetchTeamAccess } from '#lib/api/teamAccess';
	import { canManageParticipants } from '#lib/helpers/teamAccess';
	import LoadBoundary from '#lib/components/LoadBoundary.svelte';
	import DocumentsManager from './DocumentsManager.svelte';
	import PaperBatch from './PaperBatch.svelte';
	import PageScanner from './PageScanner.svelte';
	import PostalModeTabs from './PostalModeTabs.svelte';
	import { openingMode, type PostalMode } from './postalMode';
	import ShipmentsHint from './ShipmentsHint.svelte';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();
	// read once: under the team area's pathname-keyed boundary, `params` can be `{}` meanwhile
	const conferenceId = untrack(() => params.conferenceId);

	const query = queryParameters({ tab: true });
	const storedMode = createPersistedState<unknown>({
		key: 'postalRegistrationMode',
		initial: 'files'
	});
	const access = $derived(await fetchTeamAccess(conferenceId));
	const canScan = $derived(canManageParticipants(access));
	const mode = $derived(openingMode({ requested: query.tab, stored: storedMode.current, canScan }));

	function open(next: PostalMode) {
		query.tab = next;
		storedMode.current = next;
	}
</script>

<div class="flex w-full min-w-0 flex-col md:p-10">
	<PostalModeTabs {mode} {canScan} onopen={open} />

	{#if mode === 'documents'}
		<div class="flex w-full flex-col gap-10 py-4">
			<DocumentsManager {conferenceId} />
		</div>
	{:else}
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
	{/if}
</div>
