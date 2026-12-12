<script lang="ts">
	import { dev } from '$app/env';
	import { pageTitle as fullTitle } from '#lib/seo/seo';
	import { page } from '$app/state';
	import { conferencePageTitle, teamRelativePath } from '#lib/data/teamRoutes';
	import type { LayoutProps } from './$types';
	import ConferenceShell from './ConferenceShell.svelte';

	let { children, params }: LayoutProps = $props();

	// Every navigation hands the layout a fresh `params`, one that only changes the query included;
	// a string that has not changed keeps the shell from asking for the membership again each time.
	const conferenceId = $derived(params.conferenceId);

	// Follows the path: a page without a `<title>` of its own showed the one of the page before it
	const pageTitle = $derived(
		conferencePageTitle(teamRelativePath({ pathname: page.url.pathname, conferenceId }))
	);
</script>

<svelte:head>
	<title>{fullTitle({ title: pageTitle, dev })}</title>
</svelte:head>

<!-- Leaving the conference, `params` can already be the next route's (no `conferenceId`) while
this layout is still on screen; its menus would build links without the id (#816). -->
{#if conferenceId}
	<ConferenceShell {conferenceId}>
		{@render children()}
	</ConferenceShell>
{/if}
