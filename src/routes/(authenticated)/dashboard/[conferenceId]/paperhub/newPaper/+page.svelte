<script lang="ts">
	import PaperEditor from '#lib/components/paper/editor/index';
	import { getCurrentUser } from '#lib/state/currentUser.svelte.js';
	import { page } from '$app/state';
	import { fetchNewPaperContext } from './newPaperContext';
	import { m } from '#lib/paraglide/messages';
	import { superForm } from 'sveltekit-superforms';
	import FormSelect from '#lib/components/form/FormSelect.svelte';
	import FormTextInput from '#lib/components/form/FormTextInput.svelte';
	import { toast } from 'svelte-sonner';
	import { logger } from '#lib/logger';
	import { editorContentStore } from '#lib/components/paper/editor/editorStore';
	import { untrack } from 'svelte';
	import { get } from 'svelte/store';
	import { createDraftAutosave } from '#lib/components/paper/draft/draftAutosave.svelte.js';
	import DraftRecoveryModal from '#lib/components/paper/draft/DraftRecoveryModal.svelte';
	import { createPaper, type NewPaper } from '../paperSaving';
	import NewPaperForm from '../NewPaperForm.svelte';
	import ExistingPaperNotice from '../ExistingPaperNotice.svelte';
	import DuplicatePaperModal from '../DuplicatePaperModal.svelte';
	import { findExistingPaper, type ExistingPaper } from '../existingPaper';
	import AgendaItemDiscussionPoints from '#lib/components/discussionPoints/AgendaItemDiscussionPoints.svelte';
	import {
		agendaItemOptions,
		newPaperAgendaItemId,
		newPaperSaveError,
		paperTypeOptions
	} from './newPaperOptions';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();

	// Types for draft persistence (Position/Introduction Papers only)
	interface PaperDraft {
		type: 'POSITION_PAPER' | 'INTRODUCTION_PAPER';
		agendaItemId?: string;
		content: unknown;
		savedAt: number;
	}

	const currentUser = await getCurrentUser();

	// The draft, the form and the delegation it names are seeded once; re-reading them while
	// someone is writing would discard their work.
	const conferenceId = untrack(() => params.conferenceId);

	const context = await fetchNewPaperContext({
		conferenceId,
		userId: currentUser.sub,
		typeParam: untrack(() => page.url.searchParams.get('type'))
	});
	const delegationMember = $derived(context.delegationMember);
	let delegation = $derived(delegationMember?.delegation);
	let committee = $derived(delegationMember?.assignedCommittee);
	const conferenceAgendaItems = $derived(context.conferenceAgendaItems);

	let form = superForm(context.form, {
		onSubmit: (input) => {
			// We don't want to send a POST request to the server, instead we are handling the GraphQL mutation locally
			input.cancel();
		}
	});
	let { form: formData } = $derived(form);

	// Created once the form exists: the recovery modal renders as soon as the draft does, and
	// restoring writes into the form, which before the context had loaded was not there yet (#772).
	const draft = createDraftAutosave<PaperDraft, unknown>({
		storageKey: `paperDraft_${conferenceId}`,
		options: {
			readContent: () => get(editorContentStore),
			toDraft: (content, savedAt) => {
				const currentFormData = get(form.form);
				return {
					type: currentFormData.type,
					agendaItemId: currentFormData.agendaItemId,
					content,
					savedAt
				};
			},
			applyDraft: (saved) => {
				$formData.type = saved.type;
				if (saved.agendaItemId) {
					$formData.agendaItemId = saved.agendaItemId;
				}
				$editorContentStore = saved.content;
			},
			resetEditor: () => {
				$editorContentStore = undefined;
			}
		}
	});

	let isNSA = $derived(delegation?.assignedRole?.kind === 'NON_STATE_ACTOR');

	const typeOptions = $derived(paperTypeOptions(context.types));

	const agendaItems = $derived(
		agendaItemOptions({
			isNSA,
			type: $formData.type,
			conferenceAgendaItems,
			committeeAgendaItems: committee?.agendaItems
		})
	);

	/**
	 * The paper of the same type and topic the author already wrote, while the warning is open, with
	 * the paper that was checked against it: confirming creates that one, whatever the form holds by
	 * then.
	 */
	let duplicate = $state<{ existing: ExistingPaper; paper: NewPaper; submit: boolean } | null>(
		null
	);

	const saveFile = async (submit: boolean) => {
		// Use TipTap editor content store
		const content = $editorContentStore;

		const error = newPaperSaveError({
			type: $formData.type,
			agendaItemId: $formData.agendaItemId,
			content
		});
		if (error) {
			toast.error(error);
			return;
		}

		// What gets checked is what gets created: the form stays editable while the lookup runs
		const paper: NewPaper = {
			conferenceId: params.conferenceId,
			delegationId: delegation?.id,
			type: $formData.type,
			content,
			agendaItemId: newPaperAgendaItemId({
				type: $formData.type,
				agendaItemId: $formData.agendaItemId
			})
		};

		// A second paper of the same type on the same topic is created only once confirmed
		let existing: ExistingPaper | undefined;
		try {
			existing = paper.delegationId
				? await findExistingPaper({
						userId: currentUser.sub,
						delegationId: paper.delegationId,
						type: paper.type,
						agendaItemId: paper.agendaItemId
					})
				: undefined;
		} catch (lookupError) {
			logger.warn('Looking for an existing paper before saving failed', lookupError);
			toast.error(submit ? m.paperSubmitError() : m.paperSaveDraftError());
			return;
		}
		if (existing) {
			duplicate = { existing, paper, submit };
			return;
		}
		await create({ paper, submit });
	};

	/** Creates the second paper the author confirmed, closing the warning first. */
	const confirmDuplicate = () => {
		// Taken before closing: the warning's values are read from `duplicate`, gone once it is null
		const pending = duplicate;
		duplicate = null;
		if (pending) void create({ paper: pending.paper, submit: pending.submit });
	};

	const create = async ({ paper, submit }: { paper: NewPaper; submit: boolean }) => {
		await createPaper({
			paper,
			submit,
			onCreated: () => {
				// Clear store so next paper creation starts fresh
				$editorContentStore = undefined;
				// Clear localStorage draft on successful submission
				draft.clear();
			}
		});
	};
</script>

<DraftRecoveryModal {draft} />
{#if duplicate}
	{@const { existing, paper, submit } = duplicate}
	<DuplicatePaperModal
		{conferenceId}
		{existing}
		type={paper.type}
		{submit}
		onLeave={() => draft.save()}
		onCancel={() => (duplicate = null)}
		onConfirm={confirmDuplicate}
	/>
{/if}

<NewPaperForm title={m.newPaper()} {form} onSave={saveFile} offered={context.types.length > 0}>
	{#snippet details()}
		<FormTextInput {form} name="delegation" disabled label={m.delegation()} />
		<FormSelect
			name="type"
			label={m.paperType()}
			{form}
			options={typeOptions}
			placeholder={m.paperType()}
		/>

		{#if $formData.committee}
			<FormTextInput {form} name="committee" disabled label={m.committee()} />
		{/if}
		{#if $formData.type !== 'INTRODUCTION_PAPER'}
			<FormSelect name="agendaItemId" label={m.paperAgendaItem()} {form} options={agendaItems} />
			<AgendaItemDiscussionPoints agendaItemId={$formData.agendaItemId} compact />
		{/if}
		{#if delegation}
			<ExistingPaperNotice
				{conferenceId}
				userId={currentUser.sub}
				delegationId={delegation.id}
				type={$formData.type}
				agendaItemId={$formData.agendaItemId}
			/>
		{/if}
	{/snippet}
	{#snippet editor()}
		{#key draft.editorKey}
			<PaperEditor.PaperFormat editable />
		{/key}
	{/snippet}
</NewPaperForm>
