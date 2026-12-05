import {
	documentConditionSchema,
	type Condition,
	type ParticipationKind
} from '#lib/documents/conditions';
import { canonicalJson } from '#lib/documents/fingerprint';
import type { DocumentKind } from '#lib/documents/schema';
import type { DocumentStepKind } from '#lib/documents/steps';

/** A document's settings beside its text, as the team and admin editors change them. */
export type DocumentSettings = {
	title: string;
	audience: ParticipationKind[];
	/** When it is asked at all, by age and part; null: of everyone in its audience. */
	condition: Condition | null;
	needsGuardianSignature: boolean;
	guardianCount: 1 | 2;
	guardianText: string | null;
};

/** The settings of a document or template row. */
export function settingsOf(row: {
	title: string;
	audience: readonly ParticipationKind[];
	/** As the API answers it (JSON); what does not read as a condition counts as none. */
	condition?: unknown;
	needsGuardianSignature: boolean;
	guardianCount: number;
	guardianText?: string | null;
}): DocumentSettings {
	return {
		title: row.title,
		audience: [...row.audience],
		condition: documentConditionSchema.safeParse(row.condition).data ?? null,
		needsGuardianSignature: row.needsGuardianSignature,
		guardianCount: row.guardianCount === 1 ? 1 : 2,
		guardianText: row.guardianText ?? null
	};
}

/** The settings that differ, for a granular update; empty when nothing changed. */
export function changedSettings({
	before,
	after
}: {
	before: DocumentSettings;
	after: DocumentSettings;
}): Partial<DocumentSettings> {
	const changes: Partial<DocumentSettings> = {};
	if (after.title.trim() !== before.title) changes.title = after.title.trim();
	if (after.audience.toSorted().join() !== before.audience.toSorted().join())
		changes.audience = after.audience;
	if (canonicalJson(after.condition) !== canonicalJson(before.condition))
		changes.condition = after.condition;
	if (after.needsGuardianSignature !== before.needsGuardianSignature)
		changes.needsGuardianSignature = after.needsGuardianSignature;
	if (after.guardianCount !== before.guardianCount) changes.guardianCount = after.guardianCount;
	if ((after.guardianText?.trim() || null) !== before.guardianText)
		changes.guardianText = after.guardianText?.trim() || null;
	return changes;
}

/** A document or template as the document lists show it. */
export type DocumentListEntry = {
	id: string;
	title: string;
	kind: DocumentKind;
	audience: readonly ParticipationKind[];
	/** When it is asked at all, as the API answers it (JSON). */
	condition?: unknown;
	needsGuardianSignature: boolean;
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
	if (!versioned) return undefined;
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
		audience: signed ? document.audience : undefined,
		condition: signed
			? (documentConditionSchema.safeParse(document.condition).data ?? undefined)
			: undefined,
		guardians: signed && document.needsGuardianSignature,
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
