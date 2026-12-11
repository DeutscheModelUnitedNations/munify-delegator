<script lang="ts" generics="T extends StatsTopicId">
	import { onMount, type Snippet } from 'svelte';
	import { fade } from 'svelte/transition';
	import { m } from '#lib/paraglide/messages';
	import { chapterAnchor, statsTopic, type StatsChapterId, type StatsTopicId } from './statsTopics';

	/**
	 * One topic of the statistics: its chapters in the order `statsTopics.ts` lists them, each a
	 * question with the widgets the page hands in for it, and a list of the chapters beside them
	 * that links into the page. A chapter's widgets stack at full width: the column spans they bring
	 * from the old one-page grid do not apply in a column.
	 */
	let {
		topic,
		chapters
	}: {
		topic: T;
		/** The widgets of each chapter of the topic */
		chapters: Record<StatsChapterId<T>, Snippet>;
	} = $props();

	const entry = $derived(statsTopic(topic));
	const contentOf = $derived(new Map<string, Snippet>(Object.entries<Snippet>(chapters)));
	const sections = $derived(
		entry.chapters.map((chapter, index) => ({
			...chapter,
			number: index + 1,
			anchor: chapterAnchor(chapter.id),
			content: contentOf.get(chapter.id)
		}))
	);

	// Every widget fetches its statistics with the filter in its query, so a filter change refetches
	// them all; `$effect.pending()` reports that refetch. They use `query`, not `liveQuery`: the
	// statistics come from materialized views, which no mutation publishes to.
	const isLoading = $derived($effect.pending() > 0);

	// A link to a chapter (`roles#committees`) can arrive while the layout still shows the page's
	// skeleton: the router finds no target then and stays at the top. Once the chapters are there,
	// go to the one the address names.
	onMount(() => {
		const anchor = decodeURIComponent(window.location.hash.slice(1));
		if (!sections.some((section) => section.anchor === anchor)) return;
		document.getElementById(anchor)?.scrollIntoView();
	});
</script>

<div class="relative flex w-full flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
	{#if isLoading}
		<div
			class="bg-base-100/50 rounded-box absolute inset-0 z-10 flex items-center justify-center"
			transition:fade={{ duration: 150 }}
		>
			<span class="loading loading-spinner loading-lg text-primary"></span>
		</div>
	{/if}

	<nav
		aria-label={m.statsChapters()}
		class="flex shrink-0 flex-col gap-1 lg:sticky lg:top-4 lg:w-60"
		data-tour="team.stats.chapters"
	>
		<p class="text-base-content/60 mb-1 text-xs font-semibold tracking-wider uppercase">
			{m.statsChapters()}
		</p>
		{#each sections as section (section.id)}
			<a
				href="#{section.anchor}"
				class="hover:bg-base-200 rounded-field flex gap-3 px-2 py-1.5 text-sm leading-snug"
			>
				<span class="text-base-content/50 w-4 shrink-0 font-semibold tabular-nums">
					{section.number}
				</span>
				<span>{section.title()}</span>
			</a>
		{/each}
	</nav>

	<div class="flex min-w-0 flex-1 flex-col gap-10">
		{#each sections as section (section.id)}
			<section
				id={section.anchor}
				aria-labelledby="{section.anchor}-title"
				class="flex scroll-mt-4 flex-col gap-3"
			>
				<div
					class="border-base-300 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b pb-2"
				>
					<h2 id="{section.anchor}-title" class="text-xl font-semibold">
						<span aria-hidden="true" class="text-base-content/40 mr-2 tabular-nums"
							>{section.number}</span
						>
						{section.title()}
					</h2>
					<p class="text-base-content/70 text-sm">{section.description()}</p>
				</div>
				<div class="flex flex-col gap-3">
					{@render section.content?.()}
				</div>
			</section>
		{/each}
	</div>
</div>
