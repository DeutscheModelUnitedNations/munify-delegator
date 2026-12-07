<script lang="ts">
	import { createFuzzySearch } from '#lib/helpers/fuzzySearch';
	import { resolve } from '$app/paths';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import PaperMatrix from './PaperMatrix.svelte';
	import { createPaperGroupsSnapshot } from './paperGroups.svelte';
	import { committeesWithPapers, fetchPaperHubCommittees } from './paperHubStructure';
	import { splitRole } from '#lib/helpers/conferenceRole';
	import RoleFlag from '#lib/components/RoleFlag.svelte';
	import { getFullTranslatedCountryNameFromISO3Code } from '#lib/utils/nationTranslationHelper.svelte.js';

	interface Props {
		conferenceId: string;
	}

	let { conferenceId }: Props = $props();

	// Search state
	let searchQuery = $state('');

	// The committees and topics first, so their cards are drawn while the papers load
	const committees = $derived(await fetchPaperHubCommittees(conferenceId));

	// Without `status`: it is the reviewers' verdict, masked on other delegations' papers, and a
	// masked column fails the whole query.
	const paperSelection = {
		id: true,
		type: true,
		createdAt: true,
		updatedAt: true,
		firstSubmittedAt: true,
		delegation: {
			id: true,
			assignedRole: {
				kind: true,
				name: true,
				abbreviation: true,
				icon: true,
				nation: { alpha2Code: true, alpha3Code: true }
			}
		}
	} as const;

	function fetchGrouped() {
		return client.query.findPapersGroupedByCommittee({
			__args: { conferenceId },
			committee: { id: true, name: true, abbreviation: true },
			agendaItems: {
				agendaItem: { id: true, title: true },
				papers: paperSelection
			}
		});
	}

	function fetchIntroductionPapers() {
		return client.query.findIntroductionPapers({
			__args: { conferenceId },
			...paperSelection
		});
	}

	type Paper = Awaited<ReturnType<typeof fetchIntroductionPapers>>[number];

	const snapshot = createPaperGroupsSnapshot(() =>
		Promise.all([fetchGrouped(), fetchIntroductionPapers()])
	);

	let loading = $derived(snapshot.loading);
	let introductionPapers = $derived(snapshot.introduction ?? []);
	let committeeGroups = $derived(committeesWithPapers({ committees, grouped: snapshot.grouped }));

	/** What a paper is searched by: the name of the nation or non-state actor of its delegation */
	const roleText = ({ delegation }: Paper) => {
		const { nation, nonStateActor } = splitRole(delegation.assignedRole);
		return nation
			? getFullTranslatedCountryNameFromISO3Code(nation.alpha3Code)
			: [nonStateActor?.name, nonStateActor?.abbreviation].filter(Boolean).join(' ');
	};

	// Filter papers by search query (delegation name), keeping the order of the papers
	const filterPapersBySearch = (papers: Paper[]) => {
		const hits = new Set(createFuzzySearch({ rows: papers, textOf: roleText })(searchQuery));
		return papers.filter((paper) => hits.has(paper));
	};

	let totalPapersCount = $derived(
		committeeGroups.reduce((sum, c) => sum + (c.papers?.length ?? 0), 0) + introductionPapers.length
	);
	const paperHref = (paperId: string) =>
		resolve(`dashboard/${conferenceId}/paperhub/view/${paperId}`);

	/**
	 * Every committee as matrix columns, topics without papers included; while searching, only the
	 * committees that still have a paper.
	 */
	let visibleCommittees = $derived(
		committeeGroups
			.map(({ committee, agendaItems }) => {
				const columns = agendaItems.map(({ agendaItem, papers }) => ({
					id: agendaItem.id,
					title: agendaItem.title,
					papers: filterPapersBySearch(papers ?? [])
				}));
				return {
					committee,
					columns,
					count: columns.reduce((sum, column) => sum + column.papers.length, 0)
				};
			})
			.filter(({ count }) => loading || !searchQuery.trim() || count > 0)
	);

	let filteredIntroPapers = $derived(filterPapersBySearch(introductionPapers));
</script>

<div class="flex flex-col gap-3 w-full" data-tour="paperhub.view.global">
	<div class="card bg-base-200 border border-base-300 p-4" data-tour="paperhub.conference.search">
		<label class="input input-bordered flex items-center gap-2 w-full">
			<i aria-hidden="true" class="ph-duotone ph-magnifying-glass text-base-content/50"></i>
			<input
				type="text"
				placeholder={m.searchByDelegation()}
				class="grow"
				bind:value={searchQuery}
			/>
		</label>

		<div class="text-sm text-base-content/60 mt-2 flex items-center gap-1">
			{m.papers()}:
			{#if loading}
				<span class="skeleton inline-block h-4 w-8" aria-hidden="true"></span>
			{:else}
				{totalPapersCount}
			{/if}
		</div>
	</div>

	{#if snapshot.error}
		<div class="alert alert-error">
			<i aria-hidden="true" class="ph-duotone ph-warning"></i>
			<span>{snapshot.error}</span>
		</div>
	{:else if !loading && committeeGroups.length === 0 && introductionPapers.length === 0}
		<div class="alert alert-info">
			<i aria-hidden="true" class="ph-duotone ph-info"></i>
			<span>{m.noPapersSubmittedYet()}</span>
		</div>
	{:else}
		{#if visibleCommittees.length > 0}
			<div class="flex flex-col gap-3" data-tour="paperhub.conference.committees">
				{#each visibleCommittees as { committee, columns, count } (committee.id)}
					<section class="card bg-base-100 border border-base-300">
						<header class="flex flex-wrap items-center justify-between gap-2 p-4 pb-2">
							<div class="flex min-w-0 items-center gap-2">
								<span class="badge badge-primary font-bold">{committee.abbreviation}</span>
								<h3 class="text-lg font-semibold">{committee.name}</h3>
							</div>
							{#if loading}
								<span class="skeleton h-5 w-20 rounded-full" aria-hidden="true"></span>
							{:else}
								<span class="badge badge-ghost">{count} {m.papers()}</span>
							{/if}
						</header>

						<div class="px-2 pb-2"><PaperMatrix {columns} {loading} {paperHref} /></div>
					</section>
				{/each}
			</div>
		{/if}

		{#if filteredIntroPapers.length > 0}
			<section
				class="card bg-base-100 border border-base-300"
				data-tour="paperhub.conference.introduction"
			>
				<header class="flex flex-wrap items-center justify-between gap-2 p-4 pb-2">
					<div class="flex min-w-0 items-center gap-2">
						<span class="badge badge-secondary font-bold">{m.nonStateActorAbbreviation()}</span>
						<h3 class="text-lg font-semibold">{m.paperTypeIntroductionPapers()}</h3>
					</div>
					<span class="badge badge-ghost">{filteredIntroPapers.length} {m.papers()}</span>
				</header>
				<div class="flex flex-wrap gap-2 p-4 pt-2">
					{#each filteredIntroPapers as paper (paper.id)}
						<a href={paperHref(paper.id)} class="btn btn-ghost btn-sm border border-base-300 gap-2">
							<RoleFlag role={paper.delegation.assignedRole} />
							<span>{roleText(paper)}</span>
						</a>
					{/each}
				</div>
			</section>
		{/if}
	{/if}
</div>
