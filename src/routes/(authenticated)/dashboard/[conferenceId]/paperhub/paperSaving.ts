import { toast } from 'svelte-sonner';
import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { client, type PapertypeEnum } from '#lib/api/rumbleClient/client';
import { m } from '#lib/paraglide/messages';
import { apiErrorMessageOf } from '#lib/api/errorCodes';
import { markErrorShown } from '#lib/utils/toast';

/** The API's reason a save was refused, or `fallback` that says which save failed. */
const saveError = (fallback: string) => (error: unknown) => {
	markErrorShown(error);
	return apiErrorMessageOf(error) ?? fallback;
};

/** The toast shown while an author saves a paper as a draft or submits it. */
export function paperSaveToastMessages(submit: boolean) {
	return {
		loading: submit ? m.paperSubmitting() : m.paperSavingDraft(),
		success: submit ? m.paperSubmittedSuccessfully() : m.paperDraftSavedSuccessfully(),
		error: saveError(submit ? m.paperSubmitError() : m.paperSaveDraftError())
	};
}

/** The toast shown while a reviewer saves their changes to someone else's paper. */
export function reviewerEditToastMessages() {
	return {
		loading: m.paperChangesSaving(),
		success: m.paperChangesSaved(),
		error: saveError(m.paperChangesSaveError())
	};
}

export interface NewPaper {
	/** Where the author returns to; the API takes the conference from the delegation. */
	conferenceId: string;
	/** Missing when the author's delegation could not be found; the save is refused then. */
	delegationId: string | undefined;
	type: PapertypeEnum;
	content: unknown;
	agendaItemId: string | undefined;
}

/**
 * Creates a paper, as a draft or already submitted, behind the save toast. Once it exists,
 * `onCreated` gets to clear the editor and its stored draft, and the author returns to the paper
 * hub.
 */
export async function createPaper({
	paper: { delegationId, conferenceId, ...paper },
	submit,
	onCreated
}: {
	paper: NewPaper;
	submit: boolean;
	onCreated: () => void;
}) {
	if (!delegationId) {
		toast.error(m.paperSaveDraftError());
		return;
	}

	const promise = client.mutate.createPaper({
		__args: { ...paper, delegationId, status: submit ? 'SUBMITTED' : 'DRAFT' },
		id: true
	});
	toast.promise(promise, paperSaveToastMessages(submit));

	const created = await promise;
	if (created.id) {
		onCreated();
		goto(resolve(`dashboard/${conferenceId}/paperhub`));
	}
}
