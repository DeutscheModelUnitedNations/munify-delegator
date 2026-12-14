<script lang="ts">
	import { resolve } from '$app/paths';
	import { client } from '#lib/api/rumbleClient/client';
	import type { PaperstatusEnum } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import Flag from '#lib/components/Flag.svelte';
	import { splitRole } from '#lib/helpers/conferenceRole';
	import { getPaperStatusIcon, getPaperTypeIcon } from '#lib/utils/enumIcons';
	import { translatePaperStatus, translatePaperType } from '#lib/utils/enumTranslations';
	import { paperEntityName } from './paperDisplay';
	import ReviewInProgressMarker from './ReviewInProgressMarker.svelte';
	import { draftsByPaper } from './reviewsInProgress';
	import { REVIEWED_BY_ME_ANCHOR } from '#lib/helpers/reviewedPapers';
	import { reviewedByMeRows } from './reviewedByMe';

	/**
	 * "Papers I reviewed", on top of the paper hub's team view: the papers whose authors handed in
	 * a version after the caller's review that nobody has reviewed yet, and below, collapsed, the
	 * other papers they reviewed. Nothing for someone who never reviewed a paper here.
	 */
	interface Props {
		conferenceId: string;
	}

	let { conferenceId }: Props = $props();

	// Other reviewers' drafts per paper: the same query the paper tables below ask (cached).
	const [reviewed, drafts] = $derived(
		await Promise.all([
			client.liveQuery.myReviewedPapers({
				__args: { conferenceId },
				paperId: true,
				myLastVerdict: true,
				myLastReviewedAt: true,
				waitingSince: true
			}),
			client.liveQuery.reviewDraftsInProgress({
				__args: { conferenceId },
				paperId: true,
				reviewerId: true,
				reviewerGivenName: true,
				reviewerFamilyName: true,
				startedAt: true,
				lastChangedAt: true
			})
		])
	);
	const othersDrafts = $derived(draftsByPaper(drafts));
	const paperIds = $derived(reviewed.map((entry) => entry.paperId));

	// An empty id list matches no paper.
	const papers = $derived(
		await client.liveQuery.papers({
			__args: { where: { id: { in: paperIds } } },
			type: true,
			status: true,
			agendaItem: { title: true, committee: { abbreviation: true, name: true } },
			delegation: {
				assignedRole: {
					kind: true,
					name: true,
					icon: true,
					nation: { alpha2Code: true, alpha3Code: true }
				}
			}
		})
	);

	const rows = $derived(
		reviewedByMeRows({ reviewed, papers: new Map(papers.map((paper) => [paper.id, paper])) })
	);
	type Row = (typeof rows.waiting)[number];

	const STATUS_COLORS: Record<PaperstatusEnum, string> = {
		DRAFT: 'text-base-content/50',
		SUBMITTED: 'text-warning',
		REVISED: 'text-info',
		CHANGES_REQUESTED: 'text-error',
		ACCEPTED: 'text-success',
		NOT_REVIEWED: 'text-base-content/60'
	};

	const formatDate = (date: Date | string | null) =>
		date ? new Date(date).toLocaleDateString(getLocale()) : '–';
</script>

{#snippet status(value: PaperstatusEnum | null | undefined)}
	{#if value}
		<span class="flex items-center gap-2 whitespace-nowrap {STATUS_COLORS[value]}">
			<i aria-hidden="true" class="ph-duotone {getPaperStatusIcon(value)}"></i>
			{translatePaperStatus(value)}
		</span>
	{:else}
		<span class="text-base-content/50">–</span>
	{/if}
{/snippet}

{#snippet table(list: Row[], waiting: boolean)}
	<div
		class="overflow-x-auto"
		data-testid={waiting ? 'reviewed-by-me-waiting' : 'reviewed-by-me-others'}
	>
		<table class="table table-sm">
			<thead>
				<tr class="text-xs text-base-content/60">
					<th>{m.country()}</th>
					<th>{m.committee()}</th>
					<th>{m.paperAgendaItem()}</th>
					<th>{m.paperType()}</th>
					<th>{m.reviewedByMeMyVerdict()}</th>
					<th>{waiting ? m.reviewedByMeHandedIn() : m.status()}</th>
				</tr>
			</thead>
			<tbody>
				{#each list as row (row.paperId)}
					{@const { nation, nonStateActor } = splitRole(row.paper.delegation.assignedRole)}
					<tr class="hover:bg-base-200/50" data-testid="reviewed-by-me-row">
						<td>
							<span class="flex items-center gap-2">
								<a
									href={resolve(`dashboard/${conferenceId}/paperhub/${row.paperId}`)}
									class="link link-hover flex items-center gap-2"
								>
									{#if nation}
										<Flag size="xs" alpha2Code={nation.alpha2Code} />
									{:else if nonStateActor}
										<Flag size="xs" nsa={true} icon={nonStateActor.icon} />
									{/if}
									<span class="truncate max-w-40"
										>{paperEntityName(row.paper.delegation) ?? m.paper()}</span
									>
								</a>
								<ReviewInProgressMarker drafts={othersDrafts.get(row.paperId)} />
							</span>
						</td>
						<td>
							{#if row.paper.agendaItem}
								<span title={row.paper.agendaItem.committee.name}>
									{row.paper.agendaItem.committee.abbreviation}
								</span>
							{:else}
								<span class="text-base-content/50">–</span>
							{/if}
						</td>
						<td class="max-w-56 truncate" title={row.paper.agendaItem?.title}>
							{row.paper.agendaItem?.title ?? '–'}
						</td>
						<td>
							<span class="flex items-center gap-2 whitespace-nowrap">
								<i aria-hidden="true" class="ph-duotone {getPaperTypeIcon(row.paper.type)}"></i>
								{translatePaperType(row.paper.type)}
							</span>
						</td>
						<td>{@render status(row.myLastVerdict)}</td>
						<td>
							{#if waiting}
								<span class="text-xs text-base-content/70">{formatDate(row.waitingSince)}</span>
							{:else}
								{@render status(row.paper.status)}
							{/if}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/snippet}

{#if reviewed.length > 0}
	<section
		id={REVIEWED_BY_ME_ANCHOR}
		class="card bg-base-200 p-4 flex flex-col gap-3 scroll-mt-20"
		aria-labelledby="reviewed-by-me-heading"
		data-tour="paperhub.team.reviewed-by-me"
	>
		<div class="flex flex-wrap items-center justify-between gap-2">
			<h2 id="reviewed-by-me-heading" class="font-semibold flex items-center gap-2">
				<i aria-hidden="true" class="ph-duotone ph-arrows-clockwise text-info"></i>
				{m.reviewedByMeTitle()}
			</h2>
			{#if rows.waiting.length > 0}
				<span class="badge badge-info badge-sm">
					{m.reviewedByMeWaitingCount({ count: rows.waiting.length })}
				</span>
			{/if}
		</div>
		<p class="text-sm text-base-content/70">{m.reviewedByMeIntro()}</p>

		{#if rows.waiting.length > 0}
			{@render table(rows.waiting, true)}
		{:else}
			<p
				class="text-sm text-base-content/60 flex items-center gap-2"
				data-testid="reviewed-by-me-empty"
			>
				<i aria-hidden="true" class="ph-duotone ph-check-circle text-success"></i>
				{m.reviewedByMeNoneWaiting()}
			</p>
		{/if}

		{#if rows.others.length > 0}
			<details class="collapse collapse-arrow bg-base-100">
				<summary class="collapse-title text-sm font-medium">
					{m.reviewedByMeOthers({ count: rows.others.length })}
				</summary>
				<div class="collapse-content">
					{@render table(rows.others, false)}
				</div>
			</details>
		{/if}
	</section>
{/if}
