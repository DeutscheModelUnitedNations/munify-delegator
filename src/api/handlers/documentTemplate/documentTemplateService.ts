import { assertFirstEntryExists } from '@m1212e/rumble';
import { eq } from 'drizzle-orm';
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
import {
	documentConditionSchema,
	factKeysOf,
	type Condition,
	type ParticipationKind
} from '#lib/documents/conditions';
import { sortOrderChanges } from '#lib/documents/order';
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

/** A document's own condition as an argument: facts only (`documentConditionSchema`). */
export const documentConditionArgSchema = jsonDocument({
	schema: documentConditionSchema,
	malformed: () => m.documentContentMalformed(),
	invalid: (details) => m.documentConditionInvalid({ details })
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
	/** null clears it: the document is asked of everyone in its audience. */
	condition?: Condition | null;
	needsGuardianSignature?: boolean | null;
	guardianCount?: number | null;
	/** null clears it (the default text prints). */
	guardianText?: string | null;
};

/** The columns of a granular update of the settings: left out keeps a field, null clears a nullable one. */
export function settingsSet(update: DocumentSettingsUpdate) {
	return {
		title: update.title ?? undefined,
		audience: update.audience ?? undefined,
		condition: update.condition,
		conditionFacts:
			update.condition === undefined
				? undefined
				: update.condition === null
					? null
					: factKeysOf(update.condition),
		needsGuardianSignature: update.needsGuardianSignature ?? undefined,
		guardianCount: update.guardianCount ?? undefined,
		guardianText: update.guardianText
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

/**
 * Puts the templates in the order of `ids` (the list's, top first); others follow in their present
 * order, unknown ids are ignored.
 */
export async function reorderDocumentTemplates(ids: readonly string[]) {
	const changed = await db.transaction(async (tx) => {
		const current = await tx.query.documentTemplate.findMany({
			columns: { id: true, sortOrder: true },
			orderBy: { sortOrder: 'asc', title: 'asc' }
		});
		return writeSortOrders({
			tx,
			table: schema.documentTemplate,
			changes: sortOrderChanges({ current, wanted: ids })
		});
	});
	if (changed.length > 0) documentTemplatePubsub.updated(changed);
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Writes the sort orders of `changes` into `table`; answers the ids written. */
export async function writeSortOrders({
	tx,
	table,
	changes
}: {
	tx: Tx;
	table: typeof schema.documentTemplate | typeof schema.conferenceDocument;
	changes: readonly { id: string; sortOrder: number }[];
}) {
	for (const { id, sortOrder } of changes) {
		await tx.update(table).set({ sortOrder }).where(eq(table.id, id));
	}
	return changes.map(({ id }) => id);
}
