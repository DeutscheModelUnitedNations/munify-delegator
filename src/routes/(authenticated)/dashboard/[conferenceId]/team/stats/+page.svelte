<script lang="ts">
	import { untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import { fade } from 'svelte/transition';
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { statsQueryFilter } from './stats.svelte';
	import { chapterAnchor, STATS_TOPICS, type StatsTopicId } from './statsTopics';
	import { statsOpenItems } from './statsOpenItems';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();
	const conferenceId = untrack(() => params.conferenceId);

	// One figure per topic and what is open: a handful of numbers from the same statistics the
	// topics show in full.
	const stats = $derived(
		await client.query.getConferenceStatistics({
			__args: { conferenceId, filter: statsQueryFilter() },
			registered: { total: true, applied: true },
			roleBased: {
				delegationMembersWithRole: true,
				delegationMembersWithoutRole: true,
				singleParticipantsWithRole: true,
				singleParticipantsWithoutRole: true
			},
			schoolStats: { school: true },
			nationalityDistribution: { country: true },
			waitingList: { unassigned: true },
			postalPaymentProgress: { maxParticipants: true, bothComplete: true, neitherComplete: true },
			paperStats: { total: true, withoutReviews: true },
			messages: { messages: { total: true }, responses: { waiting: true } }
		})
	);

	const figures = $derived.by((): Record<StatsTopicId, { value: number; caption: string }> => {
		const { roleBased, postalPaymentProgress: progress, paperStats } = stats;
		return {
			registration: {
				value: stats.registered.applied,
				caption: m.statsFigureApplied({ total: stats.registered.total })
			},
			roles: {
				value: roleBased.delegationMembersWithRole + roleBased.singleParticipantsWithRole,
				caption: m.statsFigureWithRole({
					without: roleBased.delegationMembersWithoutRole + roleBased.singleParticipantsWithoutRole
				})
			},
			participants: {
				// `Unknown` collects the people without a school
				value: stats.schoolStats.filter((entry) => entry.school !== 'Unknown').length,
				caption: m.statsFigureSchools({ countries: stats.nationalityDistribution.length })
			},
			organisation: {
				value: progress.bothComplete,
				caption: m.statsFigureBothComplete({ expected: progress.maxParticipants })
			},
			papers: {
				value: paperStats.total,
				caption: m.statsFigurePapers({ without: paperStats.withoutReviews })
			},
			messages: { value: stats.messages.messages.total, caption: m.statsFigureMessages() }
		};
	});

	const topicHref = (topic: StatsTopicId) =>
		resolve(`/(authenticated)/dashboard/[conferenceId]/team/stats/${topic}`, { conferenceId });

	const openItems = $derived(
		statsOpenItems({
			papersWithoutFeedback: stats.paperStats.withoutReviews,
			chatsWaitingForTeam: stats.messages.responses.waiting,
			neitherPostNorPayment: stats.postalPaymentProgress.neitherComplete,
			waitingListUnassigned: stats.waitingList.unassigned
		}).map((item) => ({
			...item,
			href: `${topicHref(item.topic)}#${chapterAnchor(item.chapter)}`
		}))
	);

	const cards = $derived(
		STATS_TOPICS.map((topic) => ({
			id: topic.id,
			title: topic.title(),
			icon: topic.icon,
			href: topicHref(topic.id),
			figure: figures[topic.id],
			chapters: topic.chapters.map((chapter, index) => ({
				id: chapter.id,
				number: index + 1,
				title: chapter.title(),
				href: `${topicHref(topic.id)}#${chapterAnchor(chapter.id)}`
			}))
		}))
	);

	// A filter change refetches the figures; `$effect.pending()` reports that refetch
	const isLoading = $derived($effect.pending() > 0);
</script>

<div class="relative flex w-full flex-col gap-4">
	{#if isLoading}
		<div
			class="bg-base-100/50 rounded-box absolute inset-0 z-10 flex items-center justify-center"
			transition:fade={{ duration: 150 }}
		>
			<span class="loading loading-spinner loading-lg text-primary"></span>
		</div>
	{/if}

	<section
		aria-labelledby="stats-open-title"
		class="border-base-300 bg-base-200 rounded-box flex min-h-14 flex-wrap items-center gap-x-6 gap-y-2 border px-4 py-3"
		data-tour="team.stats.open"
	>
		<h2
			id="stats-open-title"
			class="text-base-content/60 text-xs font-semibold tracking-wider uppercase"
		>
			{m.statsOpenNow()}
		</h2>
		{#each openItems as item (item.key)}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved above, with the chapter's #anchor -->
			<a href={item.href} class="link link-hover flex items-center gap-2 text-sm">
				<i aria-hidden="true" class="ph-duotone {item.icon} text-base-content/70"></i>
				{item.label}
			</a>
		{:else}
			<p class="text-base-content/70 text-sm">{m.statsOpenNothing()}</p>
		{/each}
	</section>

	<div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3" data-tour="team.stats.cards">
		{#each cards as card (card.id)}
			<section
				aria-labelledby="stats-topic-{card.id}"
				class="card border-base-300 bg-base-200 border"
			>
				<div class="card-body gap-3 p-4">
					<h2 id="stats-topic-{card.id}" class="card-title text-base font-semibold">
						<a
							href={card.href}
							class="link-hover flex flex-1 items-center gap-2"
							aria-label={m.statsOpenTopic({ topic: card.title })}
						>
							<i aria-hidden="true" class="ph-duotone {card.icon} text-base-content/70"></i>
							<span class="flex-1">{card.title}</span>
							<i aria-hidden="true" class="ph-duotone ph-arrow-right text-base-content/50"></i>
						</a>
					</h2>
					<p class="flex flex-wrap items-baseline gap-x-2">
						<span class="text-3xl font-semibold tabular-nums">{card.figure.value}</span>
						<span class="text-base-content/70 text-sm">{card.figure.caption}</span>
					</p>
					<ol class="border-base-300 flex flex-col border-t pt-2">
						<!-- eslint-disable svelte/no-navigation-without-resolve -- resolved above, with the chapter's #anchor -->
						{#each card.chapters as chapter (chapter.id)}
							<li>
								<a
									href={chapter.href}
									class="hover:bg-base-300/50 rounded-field flex gap-3 px-1 py-1 text-sm"
								>
									<span class="text-base-content/50 w-3 shrink-0 font-semibold tabular-nums">
										{chapter.number}
									</span>
									{chapter.title}
								</a>
							</li>
						{/each}
						<!-- eslint-enable svelte/no-navigation-without-resolve -->
					</ol>
				</div>
			</section>
		{/each}
	</div>
</div>
