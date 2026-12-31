<script lang="ts">
	import { LIST_LIMITS } from '#lib/api/listLimits';
	import { resolve } from '$app/paths';
	import { client, type PaperTypeEnum } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { noReviewReasonLabel, noReviewStandardText } from '#lib/helpers/noReviewReasons';
	import { newPaperPath, returningReview } from './noReviewNotice';

	interface Props {
		paperId: string;
		conferenceId: string;
		type: PaperTypeEnum;
		/** The authors read the reviewer's comment in the history; the others only the reason. */
		forAuthor: boolean;
	}

	let { paperId, conferenceId, type, forAuthor }: Props = $props();

	// The same records the history below reads, so the cache answers both
	const paper = $derived(
		await client.subscribe.paper({
			__args: { id: paperId },
			versions: {
				__args: { limit: LIST_LIMITS.paperVersions },
				reviews: {
					__args: { limit: LIST_LIMITS.versionReviews },
					createdAt: true,
					statusAfter: true,
					noReviewReason: true,
					duplicateOfPaperId: true
				}
			}
		})
	);

	const review = $derived(returningReview(paper?.versions.flatMap((v) => v.reviews) ?? []));
	const reason = $derived(review?.noReviewReason ?? undefined);
	const standardText = $derived(reason ? noReviewStandardText(reason) : undefined);
	const newPaper = $derived(reason ? newPaperPath({ reason, type }) : undefined);
	const duplicateOf = $derived(review?.duplicateOfPaperId ?? undefined);
</script>

<div class="alert alert-warning items-start" role="status" data-testid="no-review-notice">
	<i aria-hidden="true" class="ph-duotone ph-prohibit text-2xl"></i>
	<div class="flex flex-col gap-2">
		<h2 class="font-bold">{m.noReviewNoticeTitle()}</h2>
		{#if reason}
			<p data-testid="no-review-notice-reason">
				{m.noReviewNoticeReason({ reason: noReviewReasonLabel(reason) })}
			</p>
			{#if standardText}
				<p>{standardText}</p>
			{/if}
		{/if}
		{#if forAuthor}
			<p>{m.noReviewNoticeComment()}</p>
		{/if}
		<p class="text-sm">{m.noReviewHiddenFromOthers()}</p>
		{#if !newPaper}
			<p class="text-sm">{m.noReviewNoticeResubmit()}</p>
		{/if}
		{#if duplicateOf || newPaper}
			<div class="flex flex-wrap gap-2">
				{#if duplicateOf}
					<a
						class="btn btn-sm"
						href={resolve(`dashboard/${conferenceId}/paperhub/${duplicateOf}`)}
						data-testid="no-review-duplicate-link"
					>
						<i aria-hidden="true" class="ph-duotone ph-arrow-square-out"></i>
						{m.noReviewDuplicateLink()}
					</a>
				{/if}
				{#if newPaper}
					<a
						class="btn btn-sm btn-primary"
						href={resolve(`dashboard/${conferenceId}/${newPaper}`)}
						data-testid="no-review-new-paper"
					>
						<i aria-hidden="true" class="ph-duotone ph-file-plus"></i>
						{m.noReviewStartNewPaper()}
					</a>
				{/if}
			</div>
		{/if}
	</div>
</div>
