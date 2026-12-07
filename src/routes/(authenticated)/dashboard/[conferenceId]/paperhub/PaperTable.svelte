<script lang="ts">
	import { clickedLink } from '#lib/helpers/clickedLink';
	import { getLocale } from '#lib/paraglide/runtime';
	import { m } from '#lib/paraglide/messages';
	import { goto } from '$app/navigation';
	import type { ResolvedPathname } from '$app/types';
	import type { Snippet } from 'svelte';
	import Flag from '#lib/components/Flag.svelte';
	import { splitRole } from '#lib/helpers/conferenceRole';
	import { getFullTranslatedCountryNameFromISO3Code } from '#lib/utils/nationTranslationHelper.svelte.js';
	import { getPaperTypeIcon, getPaperStatusIcon } from '#lib/utils/enumIcons';
	import { translatePaperType, translatePaperStatus } from '#lib/utils/enumTranslations';
	import type { PaperstatusEnum, PapertypeEnum } from '#lib/api/rumbleClient/client';
	import type { PaperDelegationRole } from './paperDisplay';
	import type { PaperSortKey, SortConfig } from './paperSorting';

	interface Paper {
		id: string;
		type: PapertypeEnum;
		status: PaperstatusEnum;
		updatedAt: Date | null;
		firstSubmittedAt: Date | null;
		delegation: { assignedRole: PaperDelegationRole | null };
		authorParticipantId?: string | null;
	}

	interface Props {
		/** Undefined while the papers load: placeholder rows stand in for them. */
		papers: Paper[] | undefined;
		sortable?: boolean;
		sortConfig?: SortConfig | null;
		onSort?: (key: PaperSortKey) => void;
		showStatus?: boolean;
		showUpdatedAt?: boolean;
		/** Where a row leads; already passed through `resolve()`. */
		paperHref: (paperId: string) => ResolvedPathname;
		/** Something to do with a paper right from its row, such as writing to its author */
		rowAction?: Snippet<[Paper]>;
		/** The papers the caller has a review draft for, marked in their row. */
		draftPaperIds?: ReadonlySet<string>;
		/** The guided tour's anchor, for the one table it points at */
		tourAnchor?: string;
	}

	let {
		papers,
		sortable = false,
		sortConfig = null,
		onSort,
		showStatus = true,
		showUpdatedAt = true,
		paperHref,
		rowAction,
		draftPaperIds,
		tourAnchor
	}: Props = $props();

	// Type colors for icon badges
	const getTypeColor = (type: PapertypeEnum) => {
		switch (type) {
			case 'POSITION_PAPER':
				return 'text-primary';
			case 'WORKING_PAPER':
			case 'INTRODUCTION_PAPER':
			default:
				return 'text-secondary';
		}
	};

	// Status colors for icon badges
	const STATUS_COLORS: Record<PaperstatusEnum, string> = {
		DRAFT: 'text-base-content/50',
		SUBMITTED: 'text-warning',
		REVISED: 'text-info',
		CHANGES_REQUESTED: 'text-error',
		ACCEPTED: 'text-success'
	};
	const getStatusColor = (status: PaperstatusEnum) => STATUS_COLORS[status];

	/** Placeholder rows while the papers load; the widths vary so they read as text. */
	const PLACEHOLDER_ROWS = ['w-28', 'w-36', 'w-24'];

	const columnCount = $derived(
		4 + (showStatus ? 1 : 0) + (showUpdatedAt ? 1 : 0) + (rowAction ? 1 : 0)
	);

	const formatDate = (date: Date | null) => {
		if (!date) return '-';
		return new Date(date).toLocaleDateString(getLocale());
	};

	const getSortIcon = (key: PaperSortKey) => {
		if (!sortConfig || sortConfig.key !== key) return 'ph-arrows-down-up';
		return sortConfig.direction === 'asc' ? 'ph-sort-ascending' : 'ph-sort-descending';
	};

	const handleSort = (key: PaperSortKey) => {
		if (sortable && onSort) {
			onSort(key);
		}
	};

	const ariaSort = (key: PaperSortKey) => {
		if (!sortConfig || sortConfig.key !== key) return 'none';
		return sortConfig.direction === 'asc' ? 'ascending' : 'descending';
	};

	// The row is a bigger target for the mouse; keyboard and screen readers use the link in its
	// first cell, which also handles its own clicks
	const handleRowClick = ({ e, paperId }: { e: MouseEvent; paperId: string }) => {
		if (clickedLink(e)) return;
		if (e.ctrlKey || e.metaKey) {
			open(paperHref(paperId), '_blank');
		} else {
			goto(paperHref(paperId));
		}
	};

	const handleRowAuxclick = ({ e, paperId }: { e: MouseEvent; paperId: string }) => {
		if (clickedLink(e)) return;
		if (e.button === 1) {
			e.preventDefault();
			open(paperHref(paperId), '_blank', 'noopener,noreferrer');
		}
	};
</script>

{#snippet sortableHeader(
	key: PaperSortKey,
	label: { text: string } | { icon: string; title: string }
)}
	{#snippet labelContent()}
		{#if 'text' in label}
			{label.text}
		{:else}
			<i aria-hidden="true" class="ph-duotone {label.icon}"></i>
			<span class="sr-only">{label.title}</span>
		{/if}
	{/snippet}
	<th
		class={sortable ? 'hover:bg-base-200/50' : ''}
		title={'title' in label ? label.title : undefined}
		aria-sort={sortable ? ariaSort(key) : undefined}
	>
		{#if sortable}
			<button
				type="button"
				class="flex cursor-pointer items-center gap-1 select-none"
				onclick={() => handleSort(key)}
			>
				{@render labelContent()}
				<i aria-hidden="true" class="ph-duotone {getSortIcon(key)} text-xs opacity-50"></i>
			</button>
		{:else}
			<div class="flex items-center gap-1">{@render labelContent()}</div>
		{/if}
	</th>
{/snippet}

{#snippet delegationCell(delegation: Paper['delegation'])}
	{@const { nation, nonStateActor } = splitRole(delegation.assignedRole)}
	<div class="flex items-center gap-2">
		{#if nation}
			<Flag size="xs" alpha2Code={nation.alpha2Code} />
			<span class="truncate max-w-32">
				{getFullTranslatedCountryNameFromISO3Code(nation.alpha3Code)}
			</span>
		{:else if nonStateActor}
			<Flag size="xs" nsa={true} icon={nonStateActor.icon} />
			<span class="truncate max-w-32">
				{nonStateActor.name}
			</span>
		{/if}
	</div>
{/snippet}

<div class="overflow-x-auto" data-tour={tourAnchor} aria-busy={papers === undefined}>
	<table class="table table-sm">
		<thead>
			<tr class="text-xs text-base-content/60">
				{@render sortableHeader('country', { text: m.country() })}
				{@render sortableHeader('type', { text: m.paperType() })}
				{#if showStatus}
					{@render sortableHeader('status', { text: m.status() })}
				{/if}
				{@render sortableHeader('firstSubmittedAt', { text: m.submittedAt() })}
				{#if showUpdatedAt}
					{@render sortableHeader('updatedAt', { text: m.paperUpdatedAt() })}
				{/if}
				{#if rowAction}
					<th><span class="sr-only">{m.actions()}</span></th>
				{/if}
				<th aria-hidden="true"></th>
			</tr>
		</thead>
		<tbody>
			{#if papers === undefined}
				{#each PLACEHOLDER_ROWS as nameWidth (nameWidth)}
					<tr aria-hidden="true" data-testid="paper-row-placeholder">
						<td>
							<span class="flex items-center gap-2">
								<span class="skeleton h-4 w-6"></span>
								<span class="skeleton h-4 {nameWidth}"></span>
							</span>
						</td>
						<td><span class="skeleton block h-4 w-24"></span></td>
						{#if showStatus}
							<td><span class="skeleton block h-4 w-24"></span></td>
						{/if}
						<td><span class="skeleton block h-3 w-16"></span></td>
						{#if showUpdatedAt}
							<td><span class="skeleton block h-3 w-16"></span></td>
						{/if}
						{#if rowAction}
							<td></td>
						{/if}
						<td></td>
					</tr>
				{/each}
			{:else if papers.length === 0}
				<tr>
					<td colspan={columnCount} class="text-center text-base-content/60 py-4">
						{m.noPapersSubmittedYet()}
					</td>
				</tr>
			{/if}
			{#each papers ?? [] as paper (paper.id)}
				<tr
					class="hover:bg-base-200/50 cursor-pointer"
					onclick={(e) => handleRowClick({ e, paperId: paper.id })}
					onmousedown={(e) => handleRowAuxclick({ e, paperId: paper.id })}
				>
					<td>
						<span class="flex items-center gap-2">
							<a href={paperHref(paper.id)} class="link link-hover">
								{@render delegationCell(paper.delegation)}
							</a>
							{#if draftPaperIds?.has(paper.id)}
								<span
									class="tooltip tooltip-right"
									data-tip={m.reviewDraftReady()}
									data-testid="review-draft-marker"
								>
									<i aria-hidden="true" class="ph-duotone ph-note-pencil text-info"></i>
									<span class="sr-only">{m.reviewDraftReady()}</span>
								</span>
							{/if}
						</span>
					</td>
					<td>
						<span class="flex items-center gap-2 whitespace-nowrap">
							<i
								aria-hidden="true"
								class="ph-duotone {getPaperTypeIcon(paper.type)} {getTypeColor(paper.type)}"
							></i>
							{translatePaperType(paper.type)}
						</span>
					</td>
					{#if showStatus}
						<td>
							<span
								class="flex items-center gap-2 whitespace-nowrap {getStatusColor(paper.status)}"
							>
								<i aria-hidden="true" class="ph-duotone {getPaperStatusIcon(paper.status)}"></i>
								{translatePaperStatus(paper.status)}
							</span>
						</td>
					{/if}
					<td class="text-xs text-base-content/70">
						{formatDate(paper.firstSubmittedAt)}
					</td>
					{#if showUpdatedAt}
						<td class="text-xs text-base-content/70">
							{formatDate(paper.updatedAt)}
						</td>
					{/if}
					{#if rowAction}
						<td class="text-right">{@render rowAction(paper)}</td>
					{/if}
					<td class="text-right text-base-content/40" aria-hidden="true">
						<i aria-hidden="true" class="ph-duotone ph-caret-right text-xs"></i>
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>
