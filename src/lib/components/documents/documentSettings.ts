import type { ParticipationKind } from '#lib/documents/conditions';
import type { DocumentKind } from '#lib/documents/schema';

/** A document's settings beside its text, as the team and admin editors change them. */
export type DocumentSettings = {
	title: string;
	audience: ParticipationKind[];
	needsGuardianSignature: boolean;
	guardianCount: 1 | 2;
	guardianText: string | null;
	sortOrder: number;
};

/** The settings of a document or template row. */
export function settingsOf(row: {
	title: string;
	audience: readonly ParticipationKind[];
	needsGuardianSignature: boolean;
	guardianCount: number;
	guardianText?: string | null;
	sortOrder: number;
}): DocumentSettings {
	return {
		title: row.title,
		audience: [...row.audience],
		needsGuardianSignature: row.needsGuardianSignature,
		guardianCount: row.guardianCount === 1 ? 1 : 2,
		guardianText: row.guardianText ?? null,
		sortOrder: row.sortOrder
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
	if (after.needsGuardianSignature !== before.needsGuardianSignature)
		changes.needsGuardianSignature = after.needsGuardianSignature;
	if (after.guardianCount !== before.guardianCount) changes.guardianCount = after.guardianCount;
	if ((after.guardianText?.trim() || null) !== before.guardianText)
		changes.guardianText = after.guardianText?.trim() || null;
	if (after.sortOrder !== before.sortOrder) changes.sortOrder = after.sortOrder;
	return changes;
}

/** A document or template as the document lists show it. */
export type DocumentListEntry = {
	id: string;
	title: string;
	kind: DocumentKind;
	audience: readonly ParticipationKind[];
	needsGuardianSignature: boolean;
	/** The published version's number; absent while unpublished (or for templates). */
	version?: number;
	/** The draft differs from the published version. */
	unpublishedChanges?: boolean;
	signatures?: number;
};

/** The draft's state shown beside a listed document: never published, or changed since. */
export function draftStateOf({
	document,
	versioned
}: {
	document: DocumentListEntry;
	versioned: boolean;
}): 'unpublished' | 'changed' | undefined {
	if (!versioned) return undefined;
	if (document.version === undefined) return 'unpublished';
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
	const signed = document.kind === 'SIGNED';
	return {
		audience: signed ? document.audience : undefined,
		version: versioned ? document.version : undefined,
		signatures: signed ? document.signatures : undefined
	};
}
