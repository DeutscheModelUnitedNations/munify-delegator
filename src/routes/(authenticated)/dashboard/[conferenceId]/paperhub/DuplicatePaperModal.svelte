<!--
	@component
	Stops an author about to save a second paper of the same type on the same agenda item as one they
	already wrote (`findExistingPaper`): the main way out is editing the existing paper; asking the
	team is offered; creating the second paper anyway needs a ticked "I understand". Always open:
	render it inside an `{#if}`, so every attempt starts with the box unticked.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PapertypeEnum } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { translatePaperType } from '#lib/utils/enumTranslations';
	import Modal from '#lib/components/Modal.svelte';
	import AskTeamAboutPaper from './AskTeamAboutPaper.svelte';
	import type { ExistingPaper } from './existingPaper';

	interface Props {
		conferenceId: string;
		existing: ExistingPaper;
		type: PapertypeEnum;
		/** Whether the second paper would be submitted rather than saved as a draft. */
		submit: boolean;
		/** Called before leaving the page (to the paper or a chat), to keep what was written. */
		onLeave: () => void;
		onConfirm: () => void;
		onCancel: () => void;
	}

	let { conferenceId, existing, type, submit, onLeave, onConfirm, onCancel }: Props = $props();

	let open = $state(true);
	let understood = $state(false);

	const typeLabel = $derived(translatePaperType(type));
	const agendaItem = $derived(existing.agendaItem);
</script>

<Modal bind:open title={m.existingPaperModalTitle()} wide keepOpenOnBackdrop onclose={onCancel}>
	<div class="flex flex-col gap-4" data-testid="existing-paper-modal">
		<div class="alert alert-warning" role="alert">
			<i aria-hidden="true" class="ph-duotone ph-warning text-2xl"></i>
			<div class="flex flex-col gap-2">
				<span class="font-semibold">
					{agendaItem
						? m.existingPaperModalText({
								type: typeLabel,
								topic: `${agendaItem.committee.abbreviation}: ${agendaItem.title}`
							})
						: m.existingPaperModalTextWithoutTopic({ type: typeLabel })}
				</span>
				<span>{m.existingPaperModalConsequence()}</span>
			</div>
		</div>

		<p class="text-lg font-bold">{m.existingPaperModalQuestion()}</p>

		<a
			class="btn btn-primary btn-lg"
			href={resolve(`dashboard/${conferenceId}/paperhub/${existing.id}`)}
			onclick={onLeave}
		>
			<i aria-hidden="true" class="ph-duotone ph-pencil-simple-line"></i>
			{m.existingPaperModalEdit()}
		</a>
		<p class="text-base-content/70 text-sm">{m.existingPaperModalDraftKept()}</p>

		<svelte:boundary>
			<AskTeamAboutPaper {conferenceId} committeeId={agendaItem?.committee.id ?? null} {onLeave} />
			{#snippet pending()}
				<div class="skeleton h-16 w-full"></div>
			{/snippet}
			{#snippet failed()}{/snippet}
		</svelte:boundary>

		<div class="divider my-0"></div>

		<label class="flex cursor-pointer items-start gap-3">
			<input type="checkbox" class="checkbox checkbox-warning mt-0.5" bind:checked={understood} />
			<span>{m.existingPaperModalConfirm({ type: typeLabel })}</span>
		</label>
	</div>

	{#snippet action()}
		<!-- The confirm label is long: on a phone the buttons stack instead of overflowing -->
		<div class="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row sm:justify-end">
			<button type="button" class="btn" onclick={onCancel}>{m.cancel()}</button>
			<button
				type="button"
				class="btn btn-warning btn-outline"
				disabled={!understood}
				onclick={onConfirm}
			>
				{submit ? m.existingPaperModalSubmitAnyway() : m.existingPaperModalCreateAnyway()}
			</button>
		</div>
	{/snippet}
</Modal>
