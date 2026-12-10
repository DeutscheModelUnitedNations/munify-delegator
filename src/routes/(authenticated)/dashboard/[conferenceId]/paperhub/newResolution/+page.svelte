<script lang="ts">
	import PaperEditor from '#lib/components/paper/editor/index';
	import { getCurrentUser } from '#lib/state/currentUser.svelte.js';
	import { fetchNewResolutionContext } from './newResolutionContext';
	import { m } from '#lib/paraglide/messages';
	import { superForm } from 'sveltekit-superforms';
	import FormSelect from '#lib/components/form/FormSelect.svelte';
	import FormTextInput from '#lib/components/form/FormTextInput.svelte';
	import { toast } from 'svelte-sonner';
	import { resolutionStore } from '#lib/components/paper/editor/editorStore';
	import { untrack } from 'svelte';
	import {
		type Resolution,
		isClauseEmpty,
		createEmptyResolution
	} from '#lib/components/paper/editor/resolution/index';
	import { get } from 'svelte/store';
	import { createDraftAutosave } from '#lib/components/paper/draft/draftAutosave.svelte.js';
	import DraftRecoveryModal from '#lib/components/paper/draft/DraftRecoveryModal.svelte';
	import { createPaper } from '../paperSaving';
	import { paperEntityName, resolutionHeader } from '../paperDisplay';
	import NewPaperForm from '../NewPaperForm.svelte';
	import ExistingPaperNotice from '../ExistingPaperNotice.svelte';
	import AgendaItemDiscussionPoints from '#lib/components/discussionPoints/AgendaItemDiscussionPoints.svelte';
	import { agendaItemOptions } from '../newPaper/newPaperOptions';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();

	// Types for draft persistence
	interface ResolutionDraft {
		agendaItemId?: string;
		content: Resolution;
		savedAt: number;
	}

	// Helper to check if resolution has any meaningful content
	function isResolutionEmpty(resolution: Resolution): boolean {
		// Check if all preamble clauses are empty
		const preambleEmpty =
			resolution.preamble.length === 0 ||
			resolution.preamble.every((clause) => !clause.content.trim());

		// Check if all operative clauses are empty
		const operativeEmpty =
			resolution.operative.length === 0 ||
			resolution.operative.every((clause) => isClauseEmpty(clause));

		return preambleEmpty && operativeEmpty;
	}

	const currentUser = await getCurrentUser();

	// The draft, the form and the delegation it names are seeded once; re-reading them while
	// someone is writing would discard their work.
	const conferenceId = untrack(() => params.conferenceId);

	const resetResolution = () => resolutionStore.replaceResolution(createEmptyResolution(''));

	const context = await fetchNewResolutionContext({ conferenceId, userId: currentUser.sub });
	const delegationMember = $derived(context.delegationMember);
	let delegation = $derived(delegationMember.delegation);
	let conference = $derived(context.conference);
	let isNSA = $derived(delegation.assignedRole?.kind === 'NON_STATE_ACTOR');

	let form = superForm(context.form, {
		onSubmit: (input) => {
			// We don't want to send a POST request to the server, instead we are handling the GraphQL mutation locally
			input.cancel();
		}
	});
	let { form: formData } = $derived(form);

	// Created once the form exists: the recovery modal renders as soon as the draft does, and
	// restoring writes into the form, which before the context had loaded was not there yet (#772).
	const draft = createDraftAutosave<ResolutionDraft, Resolution>({
		storageKey: `resolutionDraft_${conferenceId}`,
		options: {
			// Skip saving if resolution has no meaningful content
			readContent: () =>
				isResolutionEmpty(resolutionStore.snapshot) ? undefined : resolutionStore.snapshot,
			toDraft: (content, savedAt) => ({
				agendaItemId: get(form.form).agendaItemId,
				content,
				savedAt
			}),
			applyDraft: (saved) => {
				if (saved.agendaItemId) {
					$formData.agendaItemId = saved.agendaItemId;
				}
				resolutionStore.replaceResolution(saved.content);
			},
			resetEditor: resetResolution
		}
	});

	const agendaItems = $derived(
		agendaItemOptions({
			isNSA,
			type: 'WORKING_PAPER',
			conferenceAgendaItems: context.conferenceAgendaItems,
			committeeAgendaItems: delegationMember.assignedCommittee?.agendaItems
		})
	);

	const selectedAgendaItem = $derived(
		context.conferenceAgendaItems.find((item) => item.id === $formData.agendaItemId)
	);
	// A non-state actor has no committee of its own, so the header names the agenda item's
	let committee = $derived(
		isNSA ? selectedAgendaItem?.committee : delegationMember.assignedCommittee
	);
	const committeeName = $derived(committee?.name ?? '');

	// The resolution names its committee in its text, and an NA's changes with the agenda item
	$effect(() => {
		const name = committeeName;
		if (name) untrack(() => resolutionStore.setCommitteeName(name));
	});

	// Resolution header data for working papers
	let resolutionHeaderData = $derived(
		resolutionHeader({
			conference,
			committee,
			topic: selectedAgendaItem?.title,
			authoringDelegation: paperEntityName(delegation),
			documentNumber: 'WP/DRAFT'
		})
	);

	const saveFile = async (submit: boolean) => {
		if (!$formData.agendaItemId) {
			toast.error(m.paperAgendaItemRequired());
			return;
		}

		// Read the current snapshot from the resolution store
		// A recovered draft may carry another committee's name
		resolutionStore.setCommitteeName(committeeName);
		const content = resolutionStore.snapshot;

		// Guard against empty content
		if (isResolutionEmpty(content)) {
			toast.error(m.paperContentRequired());
			return;
		}

		await createPaper({
			paper: {
				conferenceId: params.conferenceId,
				delegationId: delegation.id,
				type: 'WORKING_PAPER',
				content,
				agendaItemId: $formData.agendaItemId
			},
			submit,
			onCreated: () => {
				// Clear store so next paper creation starts fresh
				resetResolution();
				// Clear localStorage draft on successful submission
				draft.clear();
			}
		});
	};
</script>

<DraftRecoveryModal {draft} />

<NewPaperForm title={m.paperTypeWorkingPaper()} {form} onSave={saveFile} offered={context.offered}>
	{#snippet details()}
		<FormTextInput {form} name="delegation" disabled label={m.delegation()} />

		{#if $formData.committee}
			<FormTextInput {form} name="committee" disabled label={m.committee()} />
		{/if}
		<FormSelect name="agendaItemId" label={m.paperAgendaItem()} {form} options={agendaItems} />
		<AgendaItemDiscussionPoints agendaItemId={$formData.agendaItemId} compact />
		<ExistingPaperNotice
			{conferenceId}
			userId={currentUser.sub}
			delegationId={delegation.id}
			type="WORKING_PAPER"
			agendaItemId={$formData.agendaItemId}
		/>
	{/snippet}
	{#snippet editor()}
		{#key draft.editorKey}
			<PaperEditor.Resolution.ResolutionEditor
				{committeeName}
				editable
				headerData={resolutionHeaderData}
			/>
		{/key}
	{/snippet}
</NewPaperForm>
