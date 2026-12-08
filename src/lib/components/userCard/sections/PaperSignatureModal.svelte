<!--
	@component
	Records that a person signed a document on paper: the answers the paper gives, filled in on the
	document as the person sees it (starting from the answers saved for it, such as the paper
	registration's record), and the day they signed. Always open; close in `onClose`.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { client } from '#lib/api/rumbleClient/client';
	import ActionModal from '#lib/components/ActionModal.svelte';
	import DocumentView from '#lib/components/documents/DocumentView.svelte';
	import {
		answerIssues,
		rawAnswersSchema,
		visibleDocument,
		type AnswerIssue
	} from '#lib/documents/answers';
	import { PARTICIPATION_KINDS, type AnswerValue, type Answers } from '#lib/documents/conditions';
	import { parsePlaceholderValues } from '#lib/documents/placeholders';
	import { parseDocumentContent } from '#lib/documents/schema';
	import { toCalendarDay } from '#lib/helpers/calendarDay';
	import { m } from '#lib/paraglide/messages';
	import { errorToastMessage, markErrorShown } from '#lib/utils/toast';

	interface Props {
		conferenceId: string;
		participantId: string;
		documentId: string;
		onClose: () => void;
	}

	let { conferenceId, participantId, documentId, onClose }: Props = $props();

	const [situation, documents] = $derived(
		await Promise.all([
			client.query.documentSituationOf({
				__args: { participantId },
				participation: true,
				minor: true,
				placeholders: true
			}),
			client.query.conferenceDocuments({
				__args: { conferenceId },
				title: true,
				currentVersion: { content: true }
			})
		])
	);
	const document = $derived(documents.find((candidate) => candidate.id === documentId));
	const participation = $derived(
		PARTICIPATION_KINDS.find((kind) => kind === situation.participation)
	);
	const facts = $derived(
		participation && situation.minor !== null && situation.minor !== undefined
			? { minor: situation.minor, participation }
			: undefined
	);
	const content = $derived(
		document?.currentVersion ? parseDocumentContent(document.currentVersion.content) : undefined
	);

	// a one-time seed: re-reading while the team fills it in would discard their edits
	const seed = untrack(() => ({ participantId, documentId }));
	const [saved] = await client.query.conferenceParticipants({
		__args: { where: { id: { eq: seed.participantId } } },
		documentProgress: {
			__args: { where: { documentId: { eq: seed.documentId } } },
			answers: true
		}
	});
	let answers = $state<Answers>(
		rawAnswersSchema.catch({}).parse(saved?.documentProgress.at(0)?.answers ?? {})
	);
	let issues = $state<AnswerIssue[]>([]);
	let signedOn = $state(new Date().toISOString().slice(0, 10));
	let saving = $state(false);

	function answer({ fieldId, value }: { fieldId: string; value: AnswerValue | undefined }) {
		if (!content || !facts) return;
		answers = visibleDocument({
			content,
			facts,
			answers: { ...answers, [fieldId]: value }
		}).answers;
		issues = issues.filter((issue) => issue.fieldId !== fieldId);
	}

	/** Everything recording needs, once loaded and dated. */
	const recordable = $derived(
		content && facts && signedOn ? { content, facts, signedOn } : undefined
	);
	/** Required answers still missing or answers that do not fit: recording waits for none left */
	const openIssues = $derived(
		recordable
			? answerIssues({ content: recordable.content, facts: recordable.facts, answers })
			: []
	);

	async function record() {
		if (!recordable) return;
		issues = answerIssues({ content: recordable.content, facts: recordable.facts, answers });
		if (issues.length > 0) return;
		saving = true;
		try {
			await client.mutate.recordPaperSignature({
				__args: {
					participantId,
					documentId,
					answers,
					signedAt: toCalendarDay(new Date(`${recordable.signedOn}T00:00`))
				},
				signedAt: true
			});
			onClose();
		} catch (error) {
			markErrorShown(error);
			toast.error(errorToastMessage(error));
		} finally {
			saving = false;
		}
	}
</script>

<ActionModal
	title={m.documentRecordPaper()}
	confirmLabel={m.documentRecordPaper()}
	loading={saving}
	confirmDisabled={!recordable || openIssues.length > 0}
	boxClass="flex h-[calc(100dvh-2rem)] max-h-[calc(100dvh-2rem)] w-full max-w-5xl flex-col overflow-hidden"
	bodyClass="mt-4 flex min-h-0 flex-1 flex-col gap-4"
	onConfirm={record}
	{onClose}
>
	{#snippet footer()}
		{#if recordable && openIssues.length > 0}
			<span class="text-base-content/70 text-sm">
				{m.documentRecordPaperOpen({ count: openIssues.length })}
			</span>
		{/if}
	{/snippet}
	<p class="text-base-content/70 shrink-0 text-sm">{m.documentRecordPaperHint()}</p>
	{#if !facts || !content}
		<div role="alert" class="alert alert-warning alert-soft">
			{m.documentRecordPaperUnknown()}
		</div>
	{:else}
		<label class="fieldset shrink-0">
			<span class="fieldset-legend">{m.documentSignedOnDay()}</span>
			<input class="input" type="date" bind:value={signedOn} required />
		</label>
		<div class="border-base-content/10 rounded-box min-h-0 flex-1 overflow-y-auto border p-4">
			<DocumentView
				{content}
				{facts}
				{answers}
				placeholders={parsePlaceholderValues(situation.placeholders)}
				{issues}
				disabled={saving}
				onAnswer={answer}
			/>
		</div>
	{/if}
</ActionModal>
