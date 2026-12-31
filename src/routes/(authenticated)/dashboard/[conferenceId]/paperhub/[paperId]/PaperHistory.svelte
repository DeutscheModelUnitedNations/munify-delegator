<script lang="ts">
	import { LIST_LIMITS } from '#lib/api/listLimits';
	import { getLocale } from '#lib/paraglide/runtime';
	import { client, type PaperStatusEnum } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import PaperEditor from '#lib/components/paper/editor/index';
	import {
		VersionCompareModal,
		computeDiffStats
	} from '#lib/components/paper/editor/diffViewer/index';
	import type {
		ComparisonState,
		VersionForComparison,
		DiffStats
	} from '#lib/components/paper/editor/diffViewer/index';
	import { reviewSignature, translatePaperStatus } from '#lib/utils/enumTranslations';
	import { getPaperStatusIcon } from '#lib/utils/enumIcons';
	import { getStatusBadgeClass } from '../paperStatusHelpers';
	import { versionHeading } from '../paperDisplay';
	import { SvelteMap } from 'svelte/reactivity';
	import { resolve } from '$app/paths';
	import { noReviewReasonLabel } from '#lib/helpers/noReviewReasons';
	import ReviewHelpfulnessSurvey from './ReviewHelpfulnessSurvey.svelte';

	interface Props {
		paperId: string;
		conferenceId: string;
		/** The rendered paper, so review comments citing it can scroll to the quoted passage. */
		paperContainer?: HTMLElement | null;
		/**
		 * Whether the reader sees who reviewed and what they wrote: the authors. The delegation's
		 * other members and its supervisors read only the reviews they may (papers sent back without
		 * a review) and of those only the outcome and why: asking for the text would fail for them.
		 */
		showReviewText: boolean;
	}

	let { paperId, conferenceId, paperContainer = null, showReviewText }: Props = $props();

	const [history, reviewTexts] = $derived(
		await Promise.all([fetchHistory(paperId), showReviewText ? fetchReviewTexts(paperId) : null])
	);

	function fetchHistory(paperId: string) {
		return client.subscribe.paper({
			__args: { id: paperId },
			id: true,
			versions: {
				__args: { limit: LIST_LIMITS.paperVersions },
				id: true,
				version: true,
				content: true,
				createdAt: true,
				status: true,
				editedByTeam: true,
				// none outside the paper team, which reads only `editedByTeam`
				editedBy: { givenName: true, familyName: true },
				reviews: {
					__args: { limit: LIST_LIMITS.versionReviews },
					id: true,
					createdAt: true,
					statusBefore: true,
					statusAfter: true,
					noReviewReason: true,
					duplicateOfPaperId: true
				}
			}
		});
	}

	/** Who wrote each review and what: for the authors only (`showReviewText`). */
	function fetchReviewTexts(paperId: string) {
		return client.subscribe.paper({
			__args: { id: paperId },
			versions: {
				__args: { limit: LIST_LIMITS.paperVersions },
				reviews: {
					__args: { limit: LIST_LIMITS.versionReviews },
					comments: true,
					anonymousAs: true,
					anonymousName: true,
					// whether the author is asked how helpful it was (null for everybody else)
					helpfulnessFeedback: true,
					// none for the author of an anonymous review
					reviewer: { givenName: true, familyName: true }
				}
			}
		});
	}

	const textOfReview = $derived(
		new Map(
			(reviewTexts?.versions ?? []).flatMap((version) =>
				version.reviews.map((review) => [review.id, review] as const)
			)
		)
	);
	type ReviewText = NonNullable<ReturnType<typeof textOfReview.get>>;

	let versions = $derived(history?.versions ?? []);
	type Version = (typeof versions)[number];
	type Review = Version['reviews'][number];

	// One timeline of version submissions and reviews, newest first.
	let timelineEvents = $derived(
		[
			...versions.map((version) => ({
				type: 'version' as const,
				date: new Date(version.createdAt),
				version
			})),
			...versions.flatMap((version) =>
				version.reviews.map((review) => ({
					type: 'review' as const,
					date: new Date(review.createdAt),
					review
				}))
			)
		].sort((a, b) => b.date.getTime() - a.date.getTime())
	);

	type TimelineEvent = (typeof timelineEvents)[number];

	// Diff stats of each version against the one before it
	let versionStats = $derived.by(() => {
		const statsMap = new SvelteMap<string, DiffStats>();
		const sortedVersions = [...versions].sort((a, b) => a.version - b.version);
		for (let i = 1; i < sortedVersions.length; i++) {
			const prevVersion = sortedVersions[i - 1];
			const currVersion = sortedVersions[i];
			if (prevVersion.content && currVersion.content) {
				statsMap.set(
					currVersion.id,
					computeDiffStats({
						beforeContent: prevVersion.content,
						afterContent: currVersion.content
					})
				);
			}
		}
		return statsMap;
	});

	// Version comparison: the first click picks the base, the second opens the diff.
	let comparisonState = $state<ComparisonState>({
		baseVersion: null,
		compareVersion: null,
		isSelecting: false
	});
	let showCompareModal = $state(false);

	const handleCompareClick = (version: VersionForComparison) => {
		if (!comparisonState.isSelecting) {
			comparisonState = { baseVersion: version, compareVersion: null, isSelecting: true };
			return;
		}
		// Ignore if same version is selected twice
		if (comparisonState.baseVersion?.id === version.id) return;
		comparisonState = { ...comparisonState, compareVersion: version, isSelecting: false };
		showCompareModal = true;
	};

	const cancelComparison = () => {
		comparisonState = { baseVersion: null, compareVersion: null, isSelecting: false };
	};
</script>

{#snippet statusBadge(status: PaperStatusEnum)}
	<div class="badge {getStatusBadgeClass(status)} badge-sm gap-1">
		<i aria-hidden="true" class="ph-duotone {getPaperStatusIcon(status)} text-xs"></i>
		{translatePaperStatus(status)}
	</div>
{/snippet}

{#snippet versionEvent(version: Version)}
	{@const stats = versionStats.get(version.id)}
	<!-- Version submission event -->
	<div class="flex flex-wrap justify-between items-center gap-2">
		<div class="flex items-center gap-2">
			<i
				aria-hidden="true"
				class="ph-duotone {version.editedByTeam
					? 'ph-note-pencil'
					: 'ph-file-arrow-up'} text-secondary"
			></i>
			<span class="font-semibold">{versionHeading(version)}</span>
			{#if stats}
				<span class="text-xs font-mono">
					<span class="text-success">+{stats.added}</span>
					<span class="text-error">-{stats.removed}</span>
				</span>
			{/if}
		</div>
		<div class="flex flex-wrap items-center gap-2">
			{#if version.editedByTeam}
				<!-- The team's edit kept the paper's status: not a second submission -->
				<div class="badge badge-ghost badge-sm gap-1">
					<i aria-hidden="true" class="ph-duotone ph-note-pencil text-xs"></i>
					{m.paperVersionEdited()}
				</div>
			{:else if version.status}
				{@render statusBadge(version.status)}
			{/if}
			{#if versions.length > 1}
				<button
					class="btn btn-xs btn-ghost {comparisonState.baseVersion?.id === version.id
						? 'btn-active'
						: ''}"
					onclick={() => handleCompareClick(version)}
					title={m.compareVersion()}
				>
					<i aria-hidden="true" class="ph-duotone ph-git-diff"></i>
				</button>
			{/if}
		</div>
	</div>
{/snippet}

{#snippet reviewSignatureLine(text: ReviewText)}
	{#if text.reviewer}
		<span class="font-semibold">
			{text.reviewer.givenName}
			{text.reviewer.familyName}
		</span>
		{#if text.anonymousAs}
			<span class="badge badge-ghost badge-sm">
				<i aria-hidden="true" class="ph-duotone ph-mask-happy"></i>
				{m.reviewPublishedAs({
					name: reviewSignature({
						anonymousAs: text.anonymousAs,
						anonymousName: text.anonymousName
					})
				})}
			</span>
		{/if}
	{:else if text.anonymousAs}
		<span class="font-semibold"
			>{reviewSignature({
				anonymousAs: text.anonymousAs,
				anonymousName: text.anonymousName
			})}</span
		>
	{/if}
{/snippet}

{#snippet reviewEvent(review: Review)}
	{@const text = textOfReview.get(review.id)}
	<div class="flex flex-wrap justify-between items-start gap-2 mb-3">
		<div class="flex items-center gap-2">
			<i aria-hidden="true" class="ph-duotone ph-pencil-simple-line text-base-content/50"></i>
			{#if text}
				{@render reviewSignatureLine(text)}
			{/if}
		</div>
		{#if review.statusBefore && review.statusAfter}
			<div class="flex flex-wrap items-center gap-1">
				{@render statusBadge(review.statusBefore)}
				<i aria-hidden="true" class="ph-duotone ph-arrow-right text-xs text-base-content/50"></i>
				{@render statusBadge(review.statusAfter)}
			</div>
		{/if}
	</div>
	{#if review.noReviewReason}
		<!-- Sent back without a review: the reason stays in the timeline -->
		<div class="flex flex-wrap items-center gap-2 text-sm" data-testid="history-no-review-reason">
			<i aria-hidden="true" class="ph-duotone ph-prohibit"></i>
			{m.noReviewNoticeReason({ reason: noReviewReasonLabel(review.noReviewReason) })}
			{#if review.duplicateOfPaperId}
				<a
					class="link"
					href={resolve(`dashboard/${conferenceId}/paperhub/${review.duplicateOfPaperId}`)}
				>
					{m.noReviewDuplicateLink()}
				</a>
			{/if}
		</div>
	{/if}
	{#if text}
		<div
			class="rounded-field bg-base-100 border border-base-300 p-2"
			data-testid="history-review-text"
		>
			<PaperEditor.ReadOnlyContent content={text.comments} {paperContainer} />
		</div>
		{#if text.helpfulnessFeedback && text.helpfulnessFeedback !== 'NOT_ASKED'}
			<ReviewHelpfulnessSurvey reviewId={review.id} surveyState={text.helpfulnessFeedback} />
		{/if}
	{/if}
{/snippet}

{#snippet timelineItem(event: TimelineEvent, index: number)}
	<li>
		{#if index > 0}
			<hr class="bg-base-300" />
		{/if}
		<div class="timeline-start text-xs text-base-content/60 text-right pr-4 whitespace-nowrap">
			{event.date.toLocaleDateString(getLocale())} · {event.date.toLocaleTimeString(getLocale(), {
				hour: '2-digit',
				minute: '2-digit'
			})}
		</div>
		<div class="timeline-middle">
			<i
				aria-hidden="true"
				class="ph-duotone ph-caret-circle-right text-primary text-lg w-5 text-center"
			></i>
		</div>
		<div class="timeline-end w-full min-w-0 pb-4">
			{#if event.type === 'version'}
				{@render versionEvent(event.version)}
			{:else}
				<!-- Review event -->
				{@render reviewEvent(event.review)}
			{/if}
		</div>
		{#if index < timelineEvents.length - 1}
			<hr class="bg-base-300" />
		{/if}
	</li>
{/snippet}

{#if timelineEvents.length > 0}
	<div class="card bg-base-200 p-4 flex flex-col gap-2" data-tour="paperhub.paper.history">
		<h2 class="text-lg font-bold">{m.history()}</h2>
		<ul class="timeline timeline-vertical timeline-compact py-2">
			{#each timelineEvents as event, index (event.type === 'review' ? event.review.id : event.version.id)}
				{@render timelineItem(event, index)}
			{/each}
		</ul>
	</div>
{/if}

<!-- Version comparison selection indicator -->
{#if comparisonState.isSelecting}
	<div class="alert alert-info fixed bottom-4 right-4 z-50 w-auto max-w-sm shadow-lg">
		<i aria-hidden="true" class="ph-duotone ph-git-diff"></i>
		<span>{m.selectSecondVersionToCompare()}</span>
		<button class="btn btn-sm btn-ghost" onclick={cancelComparison} aria-label={m.cancel()}>
			<i aria-hidden="true" class="ph-duotone ph-x"></i>
		</button>
	</div>
{/if}

<!-- Version Compare Modal -->
{#if comparisonState.baseVersion && comparisonState.compareVersion}
	<VersionCompareModal
		bind:open={showCompareModal}
		baseVersion={comparisonState.baseVersion}
		compareVersion={comparisonState.compareVersion}
	/>
{/if}
