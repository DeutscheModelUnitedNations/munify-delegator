import { m } from '#lib/paraglide/messages';
import { getLocale } from '#lib/paraglide/runtime';
import type { JSONContent } from '@tiptap/core';
import { hasTextContent } from '#lib/helpers/tiptapText';
import type { NoReviewReason } from '#lib/helpers/noReviewReasons';

/**
 * What the review editor says about the reviewer's draft (`paperReviewDraft`): who wrote it and
 * when, and whether it was written for an older version of the paper.
 */

type Via = 'MCP' | 'UI';

interface DraftFacts {
	origin: Via;
	lastEditedVia: Via;
	createdAt: Date | string;
	updatedAt: Date | string;
}

function formatTime(value: Date | string) {
	return new Date(value).toLocaleString(getLocale(), { dateStyle: 'medium', timeStyle: 'short' });
}

/** The lines of the notice above the editor: who created the draft, and who changed it since. */
export function draftNotice(draft: DraftFacts): string[] {
	const created = formatTime(draft.createdAt);
	const lines = [
		draft.origin === 'MCP'
			? m.reviewDraftByAssistant({ time: created })
			: m.reviewDraftByYou({ time: created })
	];
	if (draft.origin === 'MCP' && draft.lastEditedVia === 'UI') {
		lines.push(m.reviewDraftEditedByYou({ time: formatTime(draft.updatedAt) }));
	}
	return lines;
}

/** The warning for a draft written for an older version than the paper's latest, if it is. */
export function staleDraftWarning({
	draftVersion,
	currentVersion
}: {
	draftVersion: number;
	currentVersion: number;
}) {
	return draftVersion < currentVersion
		? m.reviewDraftStale({ draftVersion, currentVersion })
		: undefined;
}

/**
 * Whether the stored draft the live result shows is still there: not the one this editor discarded
 * or sent, nor an earlier revision of it. `goneUpdatedAt` is the latest revision the editor knew
 * when the draft went; a live result that has not caught up yet can still show an older one (the
 * assistant's, before the editor's own save), and that one is gone too. Only a later revision is a
 * new draft (revisions only grow).
 */
export function draftStillStored({
	storedUpdatedAt,
	goneUpdatedAt
}: {
	storedUpdatedAt: number | undefined;
	goneUpdatedAt: number | undefined;
}) {
	if (storedUpdatedAt === undefined) return false;
	return goneUpdatedAt === undefined || storedUpdatedAt > goneUpdatedAt;
}

/**
 * Whether the stored draft changed since the editor last loaded or saved it, by somebody else than
 * this editor: an assistant writing it again while the page is open. Only a revision later than
 * the one the editor knows counts (revisions only grow): a live result that has not caught up with
 * the editor's own save yet still shows the assistant's earlier one.
 */
export function changedElsewhere({
	draft,
	knownUpdatedAt
}: {
	draft: { lastEditedVia: Via; updatedAt: Date | string } | null | undefined;
	knownUpdatedAt: number | undefined;
}) {
	if (!draft || draft.lastEditedVia !== 'MCP') return false;
	if (knownUpdatedAt === undefined) return true;
	return new Date(draft.updatedAt).getTime() > knownUpdatedAt;
}

/** Where saving the draft stands, shown below the editor. */
export type DraftSaveState = 'idle' | 'saving' | 'saved' | 'failed' | 'conflict';

const VERDICTS = ['CHANGES_REQUESTED', 'ACCEPTED', 'NOT_REVIEWED'] as const;

/** Whether a status is one a review can give, the only ones a draft proposes. */
function isVerdict(status: string): status is (typeof VERDICTS)[number] {
	return VERDICTS.some((verdict) => verdict === status);
}

/**
 * Why a review sends the paper back without feedback, as the editor holds it: both may still be
 * missing while the reviewer picks them.
 */
export interface EditorNoReview {
	reason: NoReviewReason | null;
	duplicateOfPaperId: string | null;
}

export const NO_NO_REVIEW: EditorNoReview = { reason: null, duplicateOfPaperId: null };

/**
 * The reason that goes with a verdict: the one picked for `NOT_REVIEWED`, none for the others
 * (picking another verdict keeps the editor's reason, but it is not stored with that one), and the
 * duplicate only for `DUPLICATE`.
 */
export function noReviewOf({
	status,
	noReview
}: {
	status: string;
	noReview: EditorNoReview | undefined;
}): EditorNoReview {
	if (status !== 'NOT_REVIEWED' || !noReview) return NO_NO_REVIEW;
	return {
		reason: noReview.reason,
		duplicateOfPaperId: noReview.reason === 'DUPLICATE' ? noReview.duplicateOfPaperId : null
	};
}

/** What the editor holds, to compare with what was stored. */
export function editorSnapshot({
	comments,
	status,
	noReview
}: {
	comments: JSONContent;
	status: string;
	noReview?: EditorNoReview;
}) {
	return JSON.stringify({ comments, status, noReview: noReviewOf({ status, noReview }) });
}

/**
 * What autosave should store, or undefined when there is nothing to: an empty editor (a reason
 * picked for a review without feedback counts, before its comment is written), a status that is
 * no verdict, or exactly what was stored last (`savedSnapshot`).
 */
export function draftSnapshotToSave({
	comments,
	status,
	noReview,
	savedSnapshot
}: {
	comments: JSONContent;
	status: string;
	noReview?: EditorNoReview;
	savedSnapshot: string | undefined;
}) {
	if (!isVerdict(status)) return undefined;
	const kept = noReviewOf({ status, noReview });
	if (!hasTextContent(comments) && kept.reason === null) return undefined;
	const snapshot = editorSnapshot({ comments, status, noReview });
	return snapshot === savedSnapshot ? undefined : { snapshot, status, noReview: kept };
}

/**
 * Whether the review can be sent as the editor holds it: one without feedback needs its reason
 * and, for a duplicate, the paper that counts instead.
 */
export function verdictComplete({
	status,
	noReview
}: {
	status: string;
	noReview: EditorNoReview | undefined;
}) {
	if (status !== 'NOT_REVIEWED') return true;
	const { reason, duplicateOfPaperId } = noReviewOf({ status, noReview });
	if (!reason) return false;
	return reason !== 'DUPLICATE' || duplicateOfPaperId !== null;
}

/** Where the editor kept unsent reviews in the browser before drafts were stored on the server. */
export const legacyDraftKey = (paperId: string) => `reviewDraft_${paperId}`;

/**
 * A review the editor kept in the browser (`legacyDraftKey`) before drafts were stored on the
 * server, if the stored text holds one with text in it. The editor takes it over once, when the
 * paper has no server draft, and saves it as one.
 */
export function legacyBrowserDraft(stored: string | null) {
	if (!stored) return undefined;
	let value: unknown;
	try {
		value = JSON.parse(stored);
	} catch {
		return undefined;
	}
	if (typeof value !== 'object' || value === null) return undefined;
	const comments: unknown = 'comments' in value ? value.comments : undefined;
	const status: unknown = 'selectedStatus' in value ? value.selectedStatus : undefined;
	if (typeof comments !== 'object' || comments === null || !hasTextContent(comments)) {
		return undefined;
	}
	return { comments, status: typeof status === 'string' && isVerdict(status) ? status : undefined };
}

/**
 * The verdict the editor starts with from a draft: the server draft's, else the one a browser
 * draft kept. Undefined when neither proposes one, and the editor picks its default.
 */
export function startingVerdict<V extends string>({
	stored,
	legacy
}: {
	stored: { statusAfter: V } | null | undefined;
	legacy: { status: V | undefined } | undefined;
}) {
	return stored?.statusAfter ?? legacy?.status;
}

const VERDICT_LABELS: Record<(typeof VERDICTS)[number], () => string> = {
	CHANGES_REQUESTED: () => m.paperStatusChangesRequested(),
	ACCEPTED: () => m.paperStatusAccepted(),
	NOT_REVIEWED: () => m.paperStatusNotReviewed()
};

/**
 * What the draft banner at the bottom of the paper says (`ReviewDraftBanner.svelte`): who wrote
 * the stored draft and when it last changed, the status it suggests, and the version it was
 * written for when that is older than the paper's latest.
 */
export function draftBannerFacts({
	draft,
	currentVersion
}: {
	draft: DraftFacts & { statusAfter: string; paperVersion: number };
	currentVersion: number;
}) {
	const time = formatTime(draft.updatedAt);
	const source =
		draft.origin === 'UI'
			? m.reviewDraftBannerByYou({ time })
			: draft.lastEditedVia === 'UI'
				? m.reviewDraftBannerByAssistantEdited({ time })
				: m.reviewDraftBannerByAssistant({ time });
	const verdict = isVerdict(draft.statusAfter)
		? m.reviewDraftBannerVerdict({ status: VERDICT_LABELS[draft.statusAfter]() })
		: undefined;
	const stale =
		draft.paperVersion < currentVersion
			? m.reviewDraftBannerStale({ draftVersion: draft.paperVersion })
			: undefined;
	return { source, verdict, stale };
}

/**
 * Whether the draft banner shows: a draft is stored, no review was sent from this page yet, and
 * the review card is not on screen (the banner points there; once it is in view it has no job).
 */
export function showDraftBanner({
	hasDraft,
	reviewed,
	reviewCardVisible
}: {
	hasDraft: boolean;
	reviewed: boolean;
	reviewCardVisible: boolean;
}) {
	return hasDraft && !reviewed && !reviewCardVisible;
}
