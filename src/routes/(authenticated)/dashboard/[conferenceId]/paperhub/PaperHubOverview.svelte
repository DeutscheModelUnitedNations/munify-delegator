<script lang="ts">
	import { LIST_LIMITS } from '#lib/api/listLimits';
	import { countsInPaperStatistics } from '#lib/helpers/paperStatistics';
	import { resolve } from '$app/paths';
	import { groupPapersByCommittee } from '#lib/helpers/papersByCommittee';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import type { PaperStatusEnum, ReviewHelpStatusEnum } from '#lib/api/rumbleClient/client';
	import PaperStatusBadges from './PaperStatusBadges.svelte';
	import PaperStatusDistribution from './PaperStatusDistribution.svelte';
	import PaperTable from './PaperTable.svelte';
	import { draftsByPaper } from './reviewsInProgress';
	import AgendaItemPaperGroup from './AgendaItemPaperGroup.svelte';
	import PaperGroupsState from './PaperGroupsState.svelte';
	import CommitteePaperGroup from './CommitteePaperGroup.svelte';
	import PaperListState from './PaperListState.svelte';
	import ReviewHelpStatusToggle from './ReviewHelpStatusToggle.svelte';
	import MyReviewStats from './MyReviewStats.svelte';
	import ReviewedByMeSection from './ReviewedByMeSection.svelte';
	import PaperHubTeamHint from './PaperHubTeamHint.svelte';
	import { FlagCollectionSection } from '#lib/components/flagCollection/index';
	import ReviewerLeaderboard from '#lib/components/paperHub/ReviewerLeaderboard.svelte';
	import { createPersistedState } from '#lib/state/persistedState.svelte.js';
	import DetailedPaperStats from '#lib/components/paperHub/DetailedPaperStats.svelte';
	import PaperReviewTimeline from '#lib/components/paperHub/PaperReviewTimeline.svelte';
	import {
		createPaperSortState,
		paperHasReviews,
		reviewProgress,
		sortPapers,
		sortPapersForReview
	} from './paperSorting';
	import { committeesWithPapers } from './paperHubStructure';
	import { createExpandedPaperGroup, createPaperGroupsSnapshot } from './paperGroups.svelte';
	import { page } from '$app/state';
	import { getCurrentUser } from '#lib/state/currentUser.svelte.js';
	import { fetchAnswersInbox } from '#lib/api/chats';
	import WriteToDelegateButton from '#lib/components/chat/WriteToDelegateButton.svelte';
	import { fetchMyPaperHubRoles } from './myPaperHubRoles';
	import LoadError from '#lib/components/LoadError.svelte';
	import { logger } from '#lib/logger';

	interface Props {
		conferenceId: string;
	}

	let { conferenceId }: Props = $props();

	// Team members answering an inbox of the chats write to a paper's author from its row. The
	// committees and topics come first (live, small, mostly cached), so every group is drawn while
	// the papers load.
	const [currentUser, myRoles, committees] = $derived(
		await Promise.all([
			getCurrentUser(),
			fetchMyPaperHubRoles(conferenceId),
			client.subscribe.committees({
				__args: { where: { conferenceId: { eq: conferenceId } }, orderBy: { createdAt: 'asc' } },
				name: true,
				abbreviation: true,
				agendaItems: {
					__args: { orderBy: { createdAt: 'asc' }, limit: LIST_LIMITS.agendaItems },
					title: true,
					reviewHelpStatus: true
				}
			})
		])
	);
	const answersInbox = $derived(
		await fetchAnswersInbox({
			conferenceId,
			userId: currentUser.sub,
			cares: myRoles.caresForParticipants
		})
	);

	// The papers the caller has a review draft for (an AI assistant may have written it).
	const myDrafts = $derived(
		await client.subscribe.myPaperReviewDrafts({ __args: { conferenceId }, paperId: true })
	);
	const draftPaperIds = $derived(new Set(myDrafts.map((draft) => draft.paperId)));
	// The papers other reviewers are working on: who and since when, never whether a person or an
	// assistant wrote their draft.
	const othersDrafts = $derived(
		myRoles.isReviewer
			? draftsByPaper(
					await client.subscribe.reviewDraftsInProgress({
						__args: { conferenceId },
						paperId: true,
						reviewerId: true,
						reviewerGivenName: true,
						reviewerFamilyName: true,
						startedAt: true,
						lastChangedAt: true
					})
				)
			: undefined
	);

	// Focus mode state - limits papers to 5 oldest without reviews (persisted to localStorage)
	const focusMode = createPersistedState({ key: 'paperHubFocusMode', initial: false });

	const paperSelection = {
		id: true,
		type: true,
		status: true,
		createdAt: true,
		updatedAt: true,
		firstSubmittedAt: true,
		authorParticipantId: true,
		delegation: {
			id: true,
			assignedRole: {
				kind: true,
				name: true,
				icon: true,
				nation: { alpha2Code: true, alpha3Code: true }
			}
		},
		versions: {
			__args: { limit: LIST_LIMITS.paperVersions },
			createdAt: true,
			status: true,
			editedByTeam: true,
			reviews: { __args: { limit: LIST_LIMITS.versionReviews }, id: true }
		}
	} as const;

	function fetchIntroductionPapers() {
		return client.query.findIntroductionPapers({
			__args: { conferenceId },
			...paperSelection
		});
	}

	async function fetchGroupedPapers() {
		return groupPapersByCommittee(
			await client.query.findAgendaItemPapers({
				__args: { conferenceId },
				...paperSelection,
				agendaItem: { id: true, committee: { id: true, name: true, abbreviation: true } }
			})
		);
	}

	type Paper = Awaited<ReturnType<typeof fetchIntroductionPapers>>[number];

	const snapshot = createPaperGroupsSnapshot(() =>
		Promise.all([fetchGroupedPapers(), fetchIntroductionPapers()])
	);
	let papersLoading = $derived(snapshot.loading);
	let introductionPapers = $derived(snapshot.introduction ?? []);
	// Every committee and topic, with its papers once they are loaded (undefined until then)
	let committeeGroups = $derived(committeesWithPapers({ committees, grouped: snapshot.grouped }));

	// Cycle through review help status values; the answer updates the live committees above
	const cycleReviewHelpStatus = async ({
		agendaItemId,
		currentStatus
	}: {
		agendaItemId: string;
		currentStatus: ReviewHelpStatusEnum;
	}) => {
		const nextStatus =
			currentStatus === 'UNSPECIFIED'
				? 'HELP_NEEDED'
				: currentStatus === 'HELP_NEEDED'
					? 'NO_HELP_WANTED'
					: 'UNSPECIFIED';

		await client.mutate.setAgendaItemReviewHelpStatus({
			__args: { agendaItemId, status: nextStatus },
			reviewHelpStatus: true
		});
	};

	// The section shown below the overview cards. The flag collection is linked as #flag-collection.
	const sectionTabs = [
		{ id: 'papers', icon: 'ph-file-text', label: () => m.papers() },
		{ id: 'flags', icon: 'ph-puzzle-piece', label: () => m.flagCollection() },
		{ id: 'leaderboard', icon: 'ph-ranking', label: () => m.reviewerLeaderboard() },
		{ id: 'statistics', icon: 'ph-chart-bar', label: () => m.statsDetailedPaperStatistics() }
	] as const;
	type Section = (typeof sectionTabs)[number]['id'];

	let section = $state<Section>(page.url.hash === '#flag-collection' ? 'flags' : 'papers');

	// Store expanded state in URL params using sveltekit-search-params
	const openGroup = createExpandedPaperGroup();

	// Status counting helper
	const countByStatus = (papers: { status: PaperStatusEnum }[]) => ({
		// papers sent back without a review are left out of the totals
		total: papers.filter((p) => countsInPaperStatistics(p.status)).length,
		SUBMITTED: papers.filter((p) => p.status === 'SUBMITTED').length,
		REVISED: papers.filter((p) => p.status === 'REVISED').length,
		CHANGES_REQUESTED: papers.filter((p) => p.status === 'CHANGES_REQUESTED').length,
		ACCEPTED: papers.filter((p) => p.status === 'ACCEPTED').length
	});

	// All papers combined (for statistics)
	let allPapers = $derived([
		...committeeGroups.flatMap((c) => c.papers ?? []),
		...introductionPapers
	]);

	// Overall status counts for the distribution chart
	let overallStatusCounts = $derived.by(() => {
		const counts = countByStatus(allPapers);
		return {
			submitted: counts.SUBMITTED,
			revised: counts.REVISED,
			changesRequested: counts.CHANGES_REQUESTED,
			accepted: counts.ACCEPTED,
			total: counts.total
		};
	});

	// Committees with their papers (for detailed stats chart)
	let statsCommittees = $derived.by(() => {
		const withPapers = committeeGroups
			.filter((c) => (c.papers?.length ?? 0) > 0)
			.map((c): { name: string; abbreviation: string; papers: Paper[] } => ({
				name: c.committee.name,
				abbreviation: c.committee.abbreviation,
				papers: c.papers ?? []
			}));

		// Add introduction papers as a pseudo-committee (NSA)
		if (introductionPapers.length > 0) {
			withPapers.push({
				name: m.paperTypeIntroductionPapers(),
				abbreviation: m.nonStateActorAbbreviation(),
				papers: introductionPapers
			});
		}

		return withPapers;
	});

	// Sorting state per agenda item
	const sortState = createPaperSortState();

	const timeOf = (date: Date | null) => (date ? new Date(date).getTime() : 0);

	const getSortedPapers = ({ agendaItemId, papers }: { agendaItemId: string; papers: Paper[] }) => {
		const config = sortState.get(agendaItemId);
		// Default: what waits for a review first, each status by its latest submission, oldest first
		let result = config ? sortPapers({ papers, config }) : sortPapersForReview(papers);

		// Apply focus mode: prioritize papers without reviews, then oldest first, limit to 5
		if (focusMode.current) {
			result.sort((a, b) => {
				const aHasReviews = paperHasReviews(a);
				const bHasReviews = paperHasReviews(b);

				// Papers without reviews come first
				if (aHasReviews !== bHasReviews) return aHasReviews ? 1 : -1;

				// Then sort by firstSubmittedAt (oldest first)
				return timeOf(a.firstSubmittedAt) - timeOf(b.firstSubmittedAt);
			});
			result = result.slice(0, 5);
		}

		return result;
	};
</script>

<!-- Status counts and review progress of a group; `xs` for the smaller agenda item rows. While the
     papers load, a placeholder of their width. -->
{#snippet statusSummary(papers: Paper[] | undefined, size: 'sm' | 'xs')}
	{#if papers === undefined}
		<span
			class="skeleton {size === 'sm' ? 'h-5 w-64' : 'h-4 w-56'} max-w-[40vw] rounded-full"
			aria-hidden="true"
		></span>
	{:else}
		{@render loadedStatusSummary(papers, size)}
	{/if}
{/snippet}

{#snippet loadedStatusSummary(papers: Paper[], size: 'sm' | 'xs')}
	<PaperStatusBadges
		counts={countByStatus(papers)}
		size={size === 'xs' ? 'small' : 'default'}
		blur={focusMode.current}
	/>
	<div class="tooltip tooltip-left" data-tip={m.reviewProgressTooltip()}>
		<span
			class="{size === 'sm' ? 'text-sm' : 'text-xs'} text-base-content/60 ml-2"
			class:blur-sm={focusMode.current}
		>
			{reviewProgress(papers)}%
		</span>
	</div>
{/snippet}

{#snippet writeToAuthor(paper: { id: string; authorParticipantId?: string | null })}
	{#if paper.authorParticipantId}
		<WriteToDelegateButton
			{conferenceId}
			participantId={paper.authorParticipantId}
			paperId={paper.id}
			compact
		/>
	{/if}
{/snippet}

<!-- Only the table of the open agenda item carries the tour's anchor: closed ones are hidden -->
{#snippet papersTable(groupId: string, papers: Paper[] | undefined, open: boolean)}
	<div class="px-2 pb-2">
		<PaperTable
			tourAnchor={open ? 'paperhub.team.table' : undefined}
			papers={papers && getSortedPapers({ agendaItemId: groupId, papers })}
			sortable={true}
			sortConfig={sortState.get(groupId)}
			onSort={(key) => sortState.toggle({ groupId, key })}
			paperHref={(paperId) => resolve(`dashboard/${conferenceId}/paperhub/${paperId}`)}
			rowAction={answersInbox ? writeToAuthor : undefined}
			{draftPaperIds}
			{othersDrafts}
		/>
	</div>
{/snippet}

<div class="flex flex-col gap-3 w-full" data-tour="paperhub.view.team">
	<PaperHubTeamHint />

	<!-- Status overview, with the focus mode and snippets as controls in its header -->
	<!-- fallow-ignore-next-line complexity -->
	{#if committees.length > 0 || introductionPapers.length > 0}
		<div class="card bg-base-200 p-4 flex flex-col gap-4" aria-busy={papersLoading}>
			<div class="flex flex-wrap items-center justify-between gap-3">
				<h2 class="font-semibold">{m.paperStatusOverview()}</h2>
				<div class="flex flex-wrap items-center gap-2" data-tour="paperhub.team.controls">
					<div class="tooltip tooltip-left" data-tip={m.focusModeDescription()}>
						<label class="flex cursor-pointer items-center gap-2 text-sm">
							<i aria-hidden="true" class="ph-duotone ph-target text-primary"></i>
							{m.focusModeLabel()}
							<input
								type="checkbox"
								class="toggle toggle-primary toggle-sm"
								bind:checked={focusMode.current}
							/>
						</label>
					</div>
					<a
						href={resolve(`dashboard/${conferenceId}/paperhub/snippets`)}
						class="btn btn-ghost btn-sm"
						title={m.reviewerSnippetsShortDescription()}
					>
						<i aria-hidden="true" class="ph-duotone ph-bookmark-simple"></i>
						{m.manageSnippets()}
					</a>
				</div>
			</div>

			{#if papersLoading}
				<div aria-hidden="true">
					<div class="skeleton h-9 w-full"></div>
					<div class="skeleton mt-2 h-4 w-80 max-w-full rounded-full"></div>
				</div>
			{:else}
				<PaperStatusDistribution counts={overallStatusCounts} blur={focusMode.current} />
			{/if}

			<MyReviewStats {conferenceId} />
		</div>
	{/if}

	<ReviewedByMeSection {conferenceId} />

	<div
		role="tablist"
		class="tabs tabs-border max-sm:flex-nowrap max-sm:overflow-x-auto"
		data-tour="paperhub.team.sections"
	>
		{#each sectionTabs as tab (tab.id)}
			<button
				role="tab"
				class="tab shrink-0 whitespace-nowrap"
				class:tab-active={section === tab.id}
				aria-selected={section === tab.id}
				onclick={() => (section = tab.id)}
			>
				<i aria-hidden="true" class="ph-duotone {tab.icon} mr-1"></i>
				{tab.label()}
			</button>
		{/each}
	</div>

	{#if section === 'papers'}
		<PaperListState
			error={snapshot.error}
			empty={!papersLoading && committees.length === 0 && introductionPapers.length === 0}
			emptyMessage={m.noPapersSubmittedYet()}
		>
			<div class="flex flex-col gap-3" data-tour="paperhub.team.papers">
				{#each committeeGroups as committeeGroup (committeeGroup.committee.id)}
					{@const helpNeededCount = committeeGroup.agendaItems.filter(
						(ai) => ai.agendaItem.reviewHelpStatus === 'HELP_NEEDED'
					).length}

					<CommitteePaperGroup committee={committeeGroup.committee} {openGroup}>
						{#snippet aside()}
							<div class="flex items-center gap-2">
								{#if helpNeededCount > 0}
									<div
										class="tooltip tooltip-warning tooltip-left"
										data-tip={m.topicsNeedHelp({ count: helpNeededCount })}
									>
										<div class="flex items-center gap-1 text-sm font-semibold text-warning">
											<i aria-hidden="true" class="ph-duotone ph-hand"></i>
											{helpNeededCount}
										</div>
									</div>
								{/if}
								{@render statusSummary(committeeGroup.papers, 'sm')}
							</div>
						{/snippet}

						<!-- Agenda Items (expanded) -->
						<div>
							{#each committeeGroup.agendaItems as agendaItemGroup (agendaItemGroup.agendaItem.id)}
								{@const agendaItem = agendaItemGroup.agendaItem}
								{@const helpStatus = agendaItem.reviewHelpStatus}
								<AgendaItemPaperGroup {agendaItem} {openGroup}>
									{#snippet leading()}
										<!-- Review Help Status Toggle -->
										<ReviewHelpStatusToggle
											status={helpStatus}
											tourAnchor={openGroup.committee === committeeGroup.committee.id
												? 'paperhub.team.help-status'
												: undefined}
											onCycle={() =>
												cycleReviewHelpStatus({
													agendaItemId: agendaItem.id,
													currentStatus: helpStatus
												})}
										/>
									{/snippet}
									{#snippet aside()}
										<div class="flex items-center gap-2">
											{@render statusSummary(agendaItemGroup.papers, 'xs')}
										</div>
									{/snippet}

									{@render papersTable(
										agendaItem.id,
										agendaItemGroup.papers,
										openGroup.topic === agendaItem.id
									)}
								</AgendaItemPaperGroup>
							{/each}
						</div>
					</CommitteePaperGroup>
				{/each}

				<!-- Introduction Papers Section (NSA papers without agenda items) -->
				{#if introductionPapers.length > 0}
					<CommitteePaperGroup {openGroup}>
						{#snippet aside()}
							<div class="flex items-center gap-2">
								{@render statusSummary(introductionPapers, 'sm')}
							</div>
						{/snippet}

						{@render papersTable(
							'introduction',
							introductionPapers,
							openGroup.committee === 'introduction'
						)}
					</CommitteePaperGroup>
				{/if}
			</div>
		</PaperListState>
	{/if}

	{#if section === 'flags'}
		<FlagCollectionSection {conferenceId} />
	{:else if section === 'leaderboard'}
		<ReviewerLeaderboard {conferenceId} />
	{:else if section === 'statistics'}
		<PaperGroupsState loading={papersLoading} error={snapshot.error} empty={!allPapers.length}>
			<DetailedPaperStats {allPapers} committeesWithPapers={statsCommittees} />
			<!-- The timeline loads every version's reviews on its own: the statistics above show meanwhile -->
			<svelte:boundary
				onerror={(error) => logger.warn('Loading the paper review timeline failed', error)}
			>
				<PaperReviewTimeline {conferenceId} />
				{#snippet pending()}
					<div
						class="card border border-base-300 bg-base-200 mt-4 p-4 flex flex-col gap-3"
						aria-busy="true"
						data-testid="paper-timeline-placeholder"
					>
						<span class="sr-only">{m.a11yLoadingContent()}</span>
						<div class="flex items-center gap-2" aria-hidden="true">
							<div class="skeleton size-5 rounded-full"></div>
							<div class="skeleton h-5 w-48"></div>
						</div>
						<div class="skeleton h-4 w-3/4" aria-hidden="true"></div>
						<div class="skeleton h-105 w-full" aria-hidden="true"></div>
					</div>
				{/snippet}
				{#snippet failed(_error, reset)}
					<div class="mt-4"><LoadError onretry={reset} /></div>
				{/snippet}
			</svelte:boundary>
		</PaperGroupsState>
	{/if}
</div>
