<!--
	@component
	A document as a participant would fill it in, for the team: switches for minor or of age and
	the participation kind, answers kept only here, and a check that names what would still be
	missing before signing. Nothing is saved.
-->
<script lang="ts">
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

	let { content }: { content: DocumentContent } = $props();

	let minor = $state(false);
	let participation = $state<ParticipationKind>('DELEGATE');
	let answers = $state<Answers>({});
	let issues = $state<AnswerIssue[]>([]);
	let checked = $state(false);

	const facts = $derived({ minor, participation });

	function answer({ fieldId, value }: { fieldId: string; value: AnswerValue | undefined }) {
		answers = withAnswer({ content, facts, answers, fieldId, value });
		if (checked) issues = answerIssues({ content, facts, answers });
	}

	function check() {
		checked = true;
		issues = answerIssues({ content, facts, answers });
	}

	function reset() {
		answers = {};
		issues = [];
		checked = false;
	}
</script>

<div class="flex flex-col gap-4" data-tour="team.documents.preview">
	<div class="bg-base-200 rounded-box flex flex-wrap items-center gap-4 p-3">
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
		<div class="ms-auto flex gap-2">
			<button type="button" class="btn btn-sm" onclick={reset}>
				<i aria-hidden="true" class="ph-duotone ph-arrow-counter-clockwise"></i>
				{m.documentPreviewReset()}
			</button>
			<button type="button" class="btn btn-sm btn-primary" onclick={check}>
				<i aria-hidden="true" class="ph-duotone ph-check-circle"></i>
				{m.documentPreviewCheck()}
			</button>
		</div>
	</div>

	{#if checked}
		<p role="status" class={['alert', issues.length ? 'alert-warning' : 'alert-success']}>
			{issues.length
				? m.documentPreviewIssues({ count: issues.length })
				: m.documentPreviewComplete()}
		</p>
	{/if}

	<div class="border-base-300 rounded-box border p-4">
		<DocumentView {content} {facts} {answers} {issues} disabled={false} onAnswer={answer} />
	</div>
</div>
