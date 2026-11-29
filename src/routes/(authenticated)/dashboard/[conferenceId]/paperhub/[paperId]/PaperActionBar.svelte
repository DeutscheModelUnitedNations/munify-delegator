<script lang="ts">
	import type { PaperstatusEnum } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';

	/**
	 * Save and submit for the paper's author, saving changes for a reviewer who switched to edit
	 * mode, and the reviewer's switch between viewing and editing.
	 */
	interface Props {
		status: PaperstatusEnum;
		viewMode: 'author' | 'reviewer';
		isReviewer: boolean;
		reviewerEditMode: boolean;
		unsavedChanges: boolean;
		onSave: (submit: boolean) => void;
	}

	let {
		status,
		viewMode,
		isReviewer,
		reviewerEditMode = $bindable(),
		unsavedChanges,
		onSave
	}: Props = $props();

	const isDraft = $derived(status === 'DRAFT');
</script>

<div class="flex items-center justify-between flex-wrap gap-2" data-tour="paperhub.paper.actions">
	<div class="contents">
		<!-- Author/Edit Actions (Left) -->
		<div class="flex gap-2">
			{#if reviewerEditMode}
				<!-- A reviewer's edit keeps the paper's status: one save, which ends the edit -->
				<button
					class="btn btn-primary btn-sm"
					onclick={() => onSave(false)}
					disabled={!unsavedChanges}
				>
					<i aria-hidden="true" class="ph-duotone ph-floppy-disk"></i>
					{m.paperSaveChanges()}
				</button>
			{:else if viewMode === 'author'}
				{#if isDraft}
					<button
						class="btn btn-warning btn-sm"
						onclick={() => onSave(false)}
						disabled={!unsavedChanges}
					>
						<i aria-hidden="true" class="ph-duotone ph-floppy-disk"></i>
						{m.paperSaveDraft()}
					</button>
				{/if}
				<button
					class="btn btn-primary btn-sm"
					onclick={() => onSave(true)}
					disabled={!unsavedChanges && !isDraft}
				>
					<i aria-hidden="true" class="ph-duotone ph-paper-plane-tilt"></i>
					{isDraft ? m.paperSubmit() : m.paperResubmit()}
				</button>
			{/if}
		</div>

		<!-- Reviewer Toggle (Right) -->
		{#if isReviewer && viewMode === 'reviewer'}
			<div class="flex gap-2">
				<button
					class="btn btn-sm {reviewerEditMode ? 'btn-warning' : 'btn-ghost'}"
					onclick={() => (reviewerEditMode = !reviewerEditMode)}
				>
					<i aria-hidden="true" class="ph-duotone {reviewerEditMode ? 'ph-eye' : 'ph-note-pencil'}"
					></i>
					{reviewerEditMode ? m.viewer() : m.edit()}
				</button>
			</div>
		{/if}
	</div>
</div>
