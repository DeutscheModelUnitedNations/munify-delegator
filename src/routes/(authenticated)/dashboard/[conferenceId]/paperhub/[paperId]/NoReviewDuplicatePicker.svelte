<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import type { DuplicateCandidate } from './noReviewCandidates';

	/**
	 * For a duplicate: the paper of the same delegation that counts instead, or a note that the
	 * delegation handed in no other.
	 */
	interface Props {
		duplicateOfPaperId: string | null;
		candidates: DuplicateCandidate[];
		onPick: (paperId: string | null) => void;
	}

	let { duplicateOfPaperId, candidates, onPick }: Props = $props();
</script>

{#if candidates.length === 0}
	<div class="alert alert-info alert-soft" role="status">
		<i aria-hidden="true" class="ph-duotone ph-info"></i>
		<span>{m.noReviewDuplicateNone()}</span>
	</div>
{:else}
	<label class="flex flex-col gap-1">
		<span class="label">{m.noReviewDuplicateLabel()}</span>
		<select
			class="select w-full"
			data-testid="no-review-duplicate"
			value={duplicateOfPaperId ?? ''}
			onchange={(event) => onPick(event.currentTarget.value || null)}
		>
			<option value="" disabled>{m.noReviewDuplicatePlaceholder()}</option>
			{#each candidates as candidate (candidate.id)}
				<option value={candidate.id}>{candidate.label}</option>
			{/each}
		</select>
	</label>
{/if}
