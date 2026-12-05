import { assertFirstEntryExists } from '@m1212e/rumble';
import { z } from 'zod';
import { db, schema } from '#api/db/db';
import { whereRows } from '#api/db/whereRows';
import { documentTemplatePubsub } from '#api/pubsub';
import { jsonDocument } from '#api/services/argSchemas';
import {
	draftContentSchema,
	EMPTY_DOCUMENT_CONTENT,
	type DocumentContent,
	type DocumentKind
} from '#lib/documents/schema';
import type { ParticipationKind } from '#lib/documents/conditions';
import { m } from '#lib/paraglide/messages';

export const documentTitleSchema = z
	.string()
	.trim()
	.min(1, { error: () => m.documentTitleRequired() })
	.max(200, { error: () => m.documentTitleRequired() });

export const guardianTextSchema = z.string().trim().max(4000);

/** A document's text as an argument: TipTap JSON in sound shapes (`draftContentSchema`). */
export const documentContentArgSchema = jsonDocument({
	schema: draftContentSchema,
	malformed: () => m.documentContentMalformed(),
	invalid: (details) => m.documentContentInvalid({ details })
});

/** Who signs a new signed document unless the team says otherwise. */
export const DEFAULT_AUDIENCE: ParticipationKind[] = ['DELEGATE', 'SINGLE', 'SUPERVISOR'];

/** Adds an empty template; returns its id. */
export async function createDocumentTemplate({
	title,
	kind,
	editorId
}: {
	title: string;
	kind: DocumentKind;
	editorId: string | null;
}) {
	const created = await db
		.insert(schema.documentTemplate)
		.values({
			title,
			kind,
			audience: kind === 'SIGNED' ? DEFAULT_AUDIENCE : [],
			content: EMPTY_DOCUMENT_CONTENT,
			updatedById: editorId
		})
		.returning({ id: schema.documentTemplate.id })
		.then(assertFirstEntryExists);
	documentTemplatePubsub.created();
	return created.id;
}

export type DocumentSettingsUpdate = {
	title?: string | null;
	audience?: ParticipationKind[] | null;
	needsGuardianSignature?: boolean | null;
	guardianCount?: number | null;
	/** null clears it (the default text prints). */
	guardianText?: string | null;
	sortOrder?: number | null;
};

/** The columns of a granular update of the settings: left out keeps a field, null clears a nullable one. */
export function settingsSet(update: DocumentSettingsUpdate) {
	return {
		title: update.title ?? undefined,
		audience: update.audience ?? undefined,
		needsGuardianSignature: update.needsGuardianSignature ?? undefined,
		guardianCount: update.guardianCount ?? undefined,
		guardianText: update.guardianText,
		sortOrder: update.sortOrder ?? undefined
	};
}

/** Changes a template; left out keeps a field. */
export async function updateDocumentTemplate({
	id,
	content,
	editorId,
	...settings
}: DocumentSettingsUpdate & {
	id: string;
	content?: DocumentContent | null;
	editorId: string | null;
}) {
	await db
		.update(schema.documentTemplate)
		.set({ ...settingsSet(settings), content: content ?? undefined, updatedById: editorId })
		.where(whereRows({ table: schema.documentTemplate, filter: { id } }));
	documentTemplatePubsub.updated(id);
}

/** Deletes a template; conferences keep their copies (their `templateId` is cleared). */
export async function deleteDocumentTemplate(id: string) {
	await db
		.delete(schema.documentTemplate)
		.where(whereRows({ table: schema.documentTemplate, filter: { id } }));
	documentTemplatePubsub.removed();
}
