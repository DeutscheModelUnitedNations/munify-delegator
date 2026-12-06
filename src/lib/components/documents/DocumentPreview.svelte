<!--
	@component
	A document as a participant would fill it in, for the team: switches for minor or of age and
	the participation kind, answers kept only here, and a running check that names what would still
	be missing before signing (fields marked once touched). Nothing is saved.
-->
<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages';
	import {
		PARTICIPATION_KINDS,
		type AnswerValue,
		type Answers,
		type ParticipationKind
	} from '#lib/documents/conditions';
	import { answerIssues, withAnswer, type AnswerIssue } from '#lib/documents/answers';
	import type { DocumentContent } from '#lib/documents/schema';
	import DocumentView from './DocumentView.svelte';
	import { participationLabel } from './labels';

	let {
		content,
		onControls
	}: {
		content: DocumentContent;
		/** Takes the switches and the check, to show them in the caller's bar; shown above without it. */
		onControls?: (controls: Snippet) => void;
	} = $props();
	untrack(() => onControls?.(controls));

	let minor = $state(false);
	let participation = $state<ParticipationKind>('DELEGATE');
	let answers = $state<Answers>({});
	/** Fields answered at least once: only their issues are marked in the document. */
	let touched = $state<string[]>([]);

	const facts = $derived({ minor, participation });
	const issues = $derived(answerIssues({ content, facts, answers }));
	const shownIssues = $derived<AnswerIssue[]>(
		issues.filter((issue) => touched.includes(issue.fieldId))
	);

	function answer({ fieldId, value }: { fieldId: string; value: AnswerValue | undefined }) {
		answers = withAnswer({ content, facts, answers, fieldId, value });
		if (!touched.includes(fieldId)) touched = [...touched, fieldId];
	}

	function reset() {
		answers = {};
		touched = [];
	}
</script>

{#snippet controls()}
	<div class="flex flex-wrap items-center gap-4" data-tour="team.documents.preview">
		<label class="label">
			<input type="checkbox" class="toggle toggle-sm" bind:checked={minor} />
			{m.documentPreviewMinor()}
		</label>
		<label class="label">
			{m.documentPreviewParticipation()}
			<select
				class="select select-sm w-auto"
				value={participation}
				onchange={(event) =>
					(participation =
						PARTICIPATION_KINDS.find((kind) => kind === event.currentTarget.value) ?? 'DELEGATE')}
			>
				{#each PARTICIPATION_KINDS as kind (kind)}
					<option value={kind}>{participationLabel[kind]()}</option>
				{/each}
			</select>
		</label>
		<div class="ms-auto flex flex-wrap items-center gap-3">
			<p
				role="status"
				data-testid="document-preview-check"
				class={[
					'flex items-center gap-1.5 text-sm font-medium',
					issues.length ? 'text-warning' : 'text-success'
				]}
			>
				<i
					aria-hidden="true"
					class={['ph-duotone text-lg', issues.length ? 'ph-warning-circle' : 'ph-check-circle']}
				></i>
				{issues.length
					? m.documentPreviewIssues({ count: issues.length })
					: m.documentPreviewComplete()}
			</p>
			<button type="button" class="btn btn-sm" onclick={reset}>
				<i aria-hidden="true" class="ph-duotone ph-arrow-counter-clockwise"></i>
				{m.documentPreviewReset()}
			</button>
		</div>
	</div>
{/snippet}

<div class="flex flex-col gap-4">
	{#if !onControls}
		<div class="bg-base-200 rounded-box p-3">{@render controls()}</div>
	{/if}
	<div class="border-base-300 rounded-box border p-4">
		<DocumentView
			{content}
			{facts}
			{answers}
			issues={shownIssues}
			disabled={false}
			onAnswer={answer}
		/>
	</div>
</div>
