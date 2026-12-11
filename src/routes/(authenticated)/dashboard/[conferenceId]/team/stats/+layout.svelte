<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { untrack } from 'svelte';
	import { dev } from '$app/env';
	import { m } from '#lib/paraglide/messages';
	import Tab from '#lib/components/tabs/Tab.svelte';
	import Tabs from '#lib/components/tabs/Tabs.svelte';
	import PageBoundary from '#lib/components/navigation/PageBoundary.svelte';
	import { STATS_PAGE_SKELETONS } from '#lib/data/teamSkeletons';
	import Filter from './widgets/Filter.svelte';
	import HistoryComparison from './widgets/HistoryComparison.svelte';
	import DaysUntil from './widgets/DaysUntil.svelte';
	import { STATS_TOPICS } from './statsTopics';
	import type { LayoutProps } from './$types';
	import { pageTitle } from '#lib/seo/seo';

	let { children, params }: LayoutProps = $props();

	// Read once: the team shell keys this section by its path up to `team/stats`, so this instance
	// never changes conference (see `pageParams.test.ts`).
	const conferenceId = untrack(() => params.conferenceId);

	// The route id is fixed per page, unlike `page.params`, so reading it here is safe: `stats` for
	// the overview, else the topic's folder.
	const openTab = $derived(page.route.id?.split('/').pop());
	// The tabs and the filter stay; only the page below them loads (the team shell leaves this
	// section's pages to this layout, see `boundaryKey`).
	const pathname = $derived(page.url.pathname);
	const skeleton = $derived(
		openTab === 'stats' ? STATS_PAGE_SKELETONS.overview : STATS_PAGE_SKELETONS.topic
	);

	const tabs = $derived([
		{
			id: 'stats',
			title: m.overview(),
			icon: 'ph-squares-four',
			href: resolve('/(authenticated)/dashboard/[conferenceId]/team/stats', { conferenceId })
		},
		...STATS_TOPICS.map((topic) => ({
			id: topic.id,
			title: topic.title(),
			icon: topic.icon,
			href: resolve(`/(authenticated)/dashboard/[conferenceId]/team/stats/${topic.id}`, {
				conferenceId
			})
		}))
	]);
</script>

<svelte:head>
	<title>{pageTitle({ title: m.statistics(), dev })}</title>
</svelte:head>

<div class="flex w-full flex-col gap-4 py-4">
	<Tabs tourAnchor="team.stats.topics">
		{#each tabs as tab (tab.id)}
			<Tab active={openTab === tab.id} title={tab.title} icon={tab.icon} href={tab.href} />
		{/each}
	</Tabs>

	<div
		class="border-base-300 bg-base-200 rounded-box flex flex-wrap items-start gap-x-8 gap-y-3 border p-3"
	>
		<Filter {conferenceId} />
		<HistoryComparison {conferenceId} />
		<DaysUntil {conferenceId} />
	</div>

	<PageBoundary key={pathname} {skeleton}>
		{@render children()}
	</PageBoundary>
</div>
