import type { DocumentKind } from '#lib/documents/schema';
import { isLockedStep, type DocumentStepKind } from '#lib/documents/steps';

/**
 * A document's settings beside its text, as the team and admin editors change them: its title,
 * and whether a minor's guardians sign it too (signed documents only).
 */
export type DocumentSettings = { title: string; guardiansSign: boolean };

/** The settings of a document or template row. */
export const settingsOf = (row: DocumentSettings): DocumentSettings => ({
	title: row.title,
	guardiansSign: row.guardiansSign
});

/** The settings that differ, for a granular update; empty when nothing changed. */
export function changedSettings({
	before,
	after
}: {
	before: DocumentSettings;
	after: DocumentSettings;
}): Partial<DocumentSettings> {
	return {
		...(after.title.trim() !== before.title ? { title: after.title.trim() } : {}),
		...(after.guardiansSign !== before.guardiansSign ? { guardiansSign: after.guardiansSign } : {})
	};
}

/** A document or template as the document lists show it. */
export type DocumentListEntry = {
	id: string;
	title: string;
	kind: DocumentKind;
	/** A minor's guardians sign its published version too (conference documents only). */
	needsGuardianSignature?: boolean;
	/** The published version's number; absent while unpublished (or for templates). */
	version?: number;
	/** The draft differs from the published version. */
	unpublishedChanges?: boolean;
	signatures?: number;
	/** A fixed step of the participants' flow: never removed, no settings. */
	step?: DocumentStepKind | null;
	/** For a step: whether its text was ever written (an untouched one needs no publishing). */
	edited?: boolean;
};

/** The icon of a fixed step in the document list. */
export const STEP_ICONS: Record<DocumentStepKind, string> = {
	INFO: 'info',
	DETAILS: 'identification-card',
	AGE: 'cake',
	GUARDIAN_SHEET: 'hand-heart',
	GUARDIAN_POST: 'envelope-simple',
	DONE: 'flag-checkered'
};

/** The icon classes before a listed document's title: its step's, or its kind's. */
export function documentIconOf(document: Pick<DocumentListEntry, 'kind' | 'step'>) {
	if (document.step) return `ph-${STEP_ICONS[document.step]} text-secondary`;
	return document.kind === 'SIGNED' ? 'ph-signature text-primary' : 'ph-book-open-text opacity-70';
}

/** The draft's state shown beside a listed document: never published, or changed since. */
export function draftStateOf({
	document,
	versioned
}: {
	document: DocumentListEntry;
	versioned: boolean;
}): 'unpublished' | 'changed' | undefined {
	// the locked steps are the app's: live from the start, never a draft
	if (!versioned || isLockedStep(document.step)) return undefined;
	if (document.version === undefined)
		return document.step && !document.edited ? undefined : 'unpublished';
	return document.unpublishedChanges ? 'changed' : undefined;
}

/** What a listed document says about itself below its title, in order. */
export function listFactsOf({
	document,
	versioned
}: {
	document: DocumentListEntry;
	versioned: boolean;
}) {
	const signed = document.kind === 'SIGNED' && !document.step;
	return {
		guardians: signed && document.needsGuardianSignature === true,
		version: versioned ? document.version : undefined,
		signatures: signed ? document.signatures : undefined
	};
}

/** Dragging and moving the document, when the list can be reordered. */
export interface ListItemDrag {
	/** Where a drop would land: before this one, or after it (the last one). */
	dropBefore: boolean;
	dropAfter: boolean;
	start: (event: DragEvent) => void;
	over: (event: DragEvent) => void;
	drop: (event: DragEvent) => void;
	end: () => void;
	/** One place up (-1) or down (1). */
	move: (by: -1 | 1) => void;
}

/**
 * A title in the narrow document list: the first letters of its words, small words left out
 * ("Verbindliche Anmeldung" → "VA"), at most three; a one-word title keeps its first two letters.
 */
export function initialsOf(title: string) {
	const words = title.split(/[\s\-–/]+/).filter((word) => /\p{L}|\p{N}/u.test(word));
	const long = words.filter((word) => word.length > 3);
	const picked = long.length > 0 ? long : words;
	if (picked.length === 1) {
		const [word] = picked;
		return word.slice(0, 2).toLocaleUpperCase();
	}
	return picked
		.slice(0, 3)
		.map((word) => word.charAt(0).toLocaleUpperCase())
		.join('');
}
