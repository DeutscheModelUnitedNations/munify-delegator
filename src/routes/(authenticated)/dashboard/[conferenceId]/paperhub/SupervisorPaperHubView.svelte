<script lang="ts">
	import { clickedLink } from '#lib/helpers/clickedLink';
	import { getLocale } from '#lib/paraglide/runtime';
	import { resolve } from '$app/paths';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import Flag from '#lib/components/Flag.svelte';
	import PaperTypeStatusColumns from './PaperTypeStatusColumns.svelte';
	import { groupPapersByDelegation } from './supervisedPapers';
	import { goto } from '$app/navigation';
	import { fetchMyPaperHubRoles } from './myPaperHubRoles';
	import { createSnapshot } from './paperGroups.svelte';

	interface Props {
		conferenceId: string;
	}

	let { conferenceId }: Props = $props();

	const assignedRoleSelection = {
		kind: true,
		name: true,
		icon: true,
		nation: { alpha2Code: true, alpha3Code: true }
	} as const;

	// The supervised delegations first, so their cards are drawn while the papers load
	const myRoles = $derived(await fetchMyPaperHubRoles(conferenceId));
	// A string, so the query below is only asked again when the ids change
	const supervisedDelegationIds = $derived(myRoles.supervisedDelegationIds.join(','));
	const delegations = $derived(
		supervisedDelegationIds
			? await client.liveQuery.delegations({
					__args: { where: { id: { in: supervisedDelegationIds.split(',') } } },
					assignedRole: assignedRoleSelection
				})
			: []
	);
	// Only a delegation with a role writes papers; one still waiting for it gets no card
	const delegationsWithRole = $derived(
		delegations
			.filter((delegation) => delegation.assignedRole)
			.map((delegation) => ({ id: delegation.id, assignedRole: delegation.assignedRole }))
	);

	function fetchSupervisedPapers() {
		return client.query.findSupervisedPapers({
			__args: { conferenceId },
			id: true,
			type: true,
			status: true,
			firstSubmittedAt: true,
			agendaItem: { title: true, committee: { abbreviation: true } },
			delegation: { id: true, assignedRole: assignedRoleSelection },
			author: { id: true, givenName: true, familyName: true }
		});
	}

	const snapshot = createSnapshot(fetchSupervisedPapers);
	let loading = $derived(snapshot.loading);

	type SupervisedPaper = Awaited<ReturnType<typeof fetchSupervisedPapers>>[number];

	let papersData = $derived(snapshot.value ?? []);

	// Group papers by delegation: every supervised one, papers or not
	let papersByDelegation = $derived(
		groupPapersByDelegation({ papers: snapshot.value, delegations: delegationsWithRole })
	);

	/** Placeholder rows while the papers load; the widths vary so they read as text. */
	const PLACEHOLDER_ROWS = ['w-48', 'w-36'];

	let statusCounts = $derived({
		total: papersData.length,
		submitted: papersData.filter((p) => p.status === 'SUBMITTED').length,
		changesRequested: papersData.filter((p) => p.status === 'CHANGES_REQUESTED').length,
		accepted: papersData.filter((p) => p.status === 'ACCEPTED').length
	});

	const paperHref = (paperId: string) => resolve(`dashboard/${conferenceId}/paperhub/${paperId}`);

	// The row is a bigger target for the mouse; keyboard and screen readers use the link in it
	const handleRowClick = ({ e, paperId }: { e: MouseEvent; paperId: string }) => {
		if (clickedLink(e)) return;
		goto(paperHref(paperId));
	};

	const formatDate = (date: Date | string | null | undefined) => {
		if (!date) return '-';
		return new Date(date).toLocaleDateString(getLocale());
	};
</script>

{#snippet topic(agendaItem: SupervisedPaper['agendaItem'])}
	{#if agendaItem}
		{#if agendaItem.committee?.abbreviation}
			<span class="badge badge-soft badge-primary badge-sm mr-1">
				{agendaItem.committee.abbreviation}
			</span>
		{/if}
		{agendaItem.title}
	{:else}
		<span class="text-base-content/40">-</span>
	{/if}
{/snippet}

<!-- A count of the stats row, or its placeholder while the papers load -->
{#snippet count(value: number)}
	{#if loading}
		<span class="skeleton inline-block h-9 w-12 align-middle" aria-hidden="true"></span>
	{:else}
		{value}
	{/if}
{/snippet}

<div class="flex flex-col gap-6" data-tour="paperhub.view.supervisor" aria-busy={loading}>
	<!-- Summary stats -->
	<div
		class="stats stats-vertical sm:stats-horizontal shadow bg-base-200"
		data-tour="paperhub.supervisor.stats"
	>
		<div class="stat">
			<div class="stat-title">{m.supervisorPapersTotal()}</div>
			<div class="stat-value">{@render count(statusCounts.total)}</div>
		</div>
		<div class="stat">
			<div class="stat-title">{m.paperStatusSubmitted()}</div>
			<div class="stat-value text-warning">{@render count(statusCounts.submitted)}</div>
		</div>
		<div class="stat">
			<div class="stat-title">{m.paperStatusChangesRequested()}</div>
			<div class="stat-value text-error">{@render count(statusCounts.changesRequested)}</div>
		</div>
		<div class="stat">
			<div class="stat-title">{m.paperStatusAccepted()}</div>
			<div class="stat-value text-success">{@render count(statusCounts.accepted)}</div>
		</div>
	</div>

	{#if snapshot.error}
		<div class="alert alert-error">
			<i aria-hidden="true" class="ph-duotone ph-warning"></i>
			<span>{snapshot.error}</span>
		</div>
	{:else if !loading && papersByDelegation.length === 0}
		<div class="alert alert-info">
			<i aria-hidden="true" class="ph-duotone ph-info"></i>
			<span>{m.supervisorPapersEmpty()}</span>
		</div>
	{:else}
		<div class="flex flex-col gap-6" data-tour="paperhub.supervisor.papers">
			<!-- Papers grouped by delegation -->
			{#each papersByDelegation as delegation (delegation.delegationId)}
				<div class="card bg-base-200 shadow-md">
					<div class="card-body max-sm:p-4">
						<h3 class="card-title flex flex-wrap items-center gap-2">
							<Flag
								size="sm"
								alpha2Code={delegation.alpha2Code}
								nsa={delegation.nsa}
								icon={delegation.icon}
							/>
							{delegation.delegationName}
							{#if delegation.papers}
								<span class="badge badge-neutral">{delegation.papers.length}</span>
							{:else}
								<span class="skeleton h-5 w-8 rounded-full" aria-hidden="true"></span>
							{/if}
						</h3>

						<div class="overflow-x-auto">
							<table class="table table-sm w-full align-middle">
								<thead>
									<tr>
										<PaperTypeStatusColumns />
										<th>{m.paperTopic()}</th>
										<th class="w-0 whitespace-nowrap">{m.author()}</th>
										<th class="w-0 whitespace-nowrap">{m.submittedAt()}</th>
										<th class="w-0"><span class="sr-only">{m.openPaper()}</span></th>
									</tr>
								</thead>
								<tbody>
									{#if delegation.papers === undefined}
										{#each PLACEHOLDER_ROWS as topicWidth (topicWidth)}
											<tr aria-hidden="true" data-testid="paper-row-placeholder">
												<td><span class="skeleton block h-4 w-6"></span></td>
												<td><span class="skeleton block h-4 w-24"></span></td>
												<td><span class="skeleton block h-4 {topicWidth} max-w-full"></span></td>
												<td><span class="skeleton block h-4 w-28"></span></td>
												<td><span class="skeleton block h-3 w-16"></span></td>
												<td></td>
											</tr>
										{/each}
									{:else if delegation.papers.length === 0}
										<tr>
											<td colspan="6" class="text-center text-base-content/60 py-4">
												{m.noPapersSubmittedYet()}
											</td>
										</tr>
									{/if}
									{#each delegation.papers ?? [] as paper (paper.id)}
										<tr
											class="hover cursor-pointer"
											onclick={(e) => handleRowClick({ e, paperId: paper.id })}
										>
											<PaperTypeStatusColumns {paper} />
											<td class="align-middle break-words">{@render topic(paper.agendaItem)}</td>
											<td class="align-middle whitespace-nowrap"
												>{paper.author.givenName} {paper.author.familyName}</td
											>

											<td class="align-middle text-sm text-base-content/60 whitespace-nowrap"
												>{formatDate(paper.firstSubmittedAt)}</td
											>

											<td class="align-middle">
												<a
													href={paperHref(paper.id)}
													class="btn btn-ghost btn-xs"
													aria-label={m.openPaper()}
												>
													<i aria-hidden="true" class="ph-duotone ph-arrow-right"></i>
												</a>
											</td>
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>
