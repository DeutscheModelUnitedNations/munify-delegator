import { assertFirstEntryExists } from '@m1212e/rumble';
import { publishedFacts } from '#lib/documents/applies';
import { and, eq, inArray, isNull, max } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '#api/db/db';
import { whereRows } from '#api/db/whereRows';
import {
	conferenceDocumentPubsub,
	conferenceDocumentVersionPubsub,
	documentSignaturePubsub,
	guardianSheetPubsub
} from '#api/pubsub';
import { supersedeSheetsOf } from '#api/handlers/documentSignature/guardianSheetService';
import { apiError, isForeignKeyViolation } from '#api/services/errors';
import { versionHash } from '#lib/documents/fingerprint';
import {
	documentContentSchemaFor,
	EMPTY_DOCUMENT_CONTENT,
	draftContentSchema,
	linkedDocumentIdsOf,
	copiesByTemplate,
	mapDocumentLinks,
	type DocumentContent,
	type DocumentKind
} from '#lib/documents/schema';
import { m } from '#lib/paraglide/messages';
import {
	settingsSet,
	writeSortOrders,
	type DocumentSettingsUpdate
} from '#api/handlers/documentTemplate/documentTemplateService';
import { sortOrderChanges } from '#lib/documents/order';
import {
	isLockedStep,
	STEP_DEFAULTS,
	stepOrderIssue,
	type DocumentStepKind
} from '#lib/documents/steps';
import { stepOrderIssueText } from '#lib/documents/stepOrderText';

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** A stored draft; one that no longer fits (never written so) reads as empty. */
function parseDraft(value: unknown): DocumentContent {
	const parsed = draftContentSchema.safeParse(value);
	return parsed.success ? parsed.data : EMPTY_DOCUMENT_CONTENT;
}

/** Adds an empty document to a conference; returns its id. */
export async function createConferenceDocument({
	conferenceId,
	title,
	kind,
	editorId
}: {
	conferenceId: string;
	title: string;
	kind: DocumentKind;
	editorId: string | null;
}) {
	const created = await db
		.insert(schema.conferenceDocument)
		.values({
			conferenceId,
			title,
			kind,
			draftContent: EMPTY_DOCUMENT_CONTENT,
			draftUpdatedById: editorId
		})
		.returning({ id: schema.conferenceDocument.id })
		.then(assertFirstEntryExists);
	conferenceDocumentPubsub.created();
	return created.id;
}

/**
 * Copies global templates into a conference as unpublished drafts: all of them, or the ones
 * named. Answers the new documents' ids; the caller publishes once its transaction committed.
 */
export async function copyDocumentTemplates({
	tx,
	conferenceId,
	templateIds
}: {
	tx: Tx;
	conferenceId: string;
	templateIds?: readonly string[];
}) {
	const templates = await tx
		.select()
		.from(schema.documentTemplate)
		.where(templateIds ? inArray(schema.documentTemplate.id, [...templateIds]) : undefined);
	if (templates.length === 0) return [];
	const created = await tx
		.insert(schema.conferenceDocument)
		.values(
			templates.map((template) => ({
				conferenceId,
				templateId: template.id,
				title: template.title,
				kind: template.kind,
				sortOrder: template.sortOrder,
				guardiansSign: template.guardiansSign,
				draftContent: template.content
			}))
		)
		.returning({
			id: schema.conferenceDocument.id,
			templateId: schema.conferenceDocument.templateId,
			draftContent: schema.conferenceDocument.draftContent
		});

	// Links between templates point at the conference's copies: the ones just made, or earlier
	// copies of the same template.
	const copies = await tx
		.select({ id: schema.conferenceDocument.id, templateId: schema.conferenceDocument.templateId })
		.from(schema.conferenceDocument)
		.where(eq(schema.conferenceDocument.conferenceId, conferenceId));
	const copyOf = copiesByTemplate([...copies, ...created]);
	for (const copy of created) {
		await tx
			.update(schema.conferenceDocument)
			.set({
				draftContent: mapDocumentLinks({
					content: parseDraft(copy.draftContent),
					target: (id) => copyOf.get(id)
				})
			})
			.where(eq(schema.conferenceDocument.id, copy.id));
	}
	return created.map(({ id }) => id);
}

/** Gives a conference the rows of the flow's fixed steps it lacks (a new one: all of them). */
export async function addStepDocuments({ tx, conferenceId }: { tx: Tx; conferenceId: string }) {
	await tx
		.insert(schema.conferenceDocument)
		.values(
			STEP_DEFAULTS.map((step) => ({
				conferenceId,
				title: step.title,
				kind: 'REFERENCE' as const,
				audience: [],
				step: step.step,
				sortOrder: step.sortOrder,
				draftContent: EMPTY_DOCUMENT_CONTENT
			}))
		)
		.onConflictDoNothing();
}

/** `copyDocumentTemplates` on its own: "add from template". */
export async function addDocumentsFromTemplates({
	conferenceId,
	templateIds
}: {
	conferenceId: string;
	templateIds: readonly string[];
}) {
	const ids = await db.transaction((tx) =>
		copyDocumentTemplates({ tx, conferenceId, templateIds })
	);
	if (ids.length > 0) conferenceDocumentPubsub.created();
	return ids;
}

/** The document, locked for the rest of the transaction; NOT_FOUND when it is gone. */
/** The row of a step the app sets (`LOCKED_START`/`LOCKED_END`): CONFLICT, the team changes none. */
function assertNotLockedStep(document: { step: DocumentStepKind | null }) {
	if (isLockedStep(document.step))
		throw apiError({ code: 'CONFLICT', message: m.documentStepNotEditable() });
}

async function lockDocument({ tx, id }: { tx: Tx; id: string }) {
	const [document] = await tx
		.select()
		.from(schema.conferenceDocument)
		.where(eq(schema.conferenceDocument.id, id))
		.for('update');
	if (!document) throw apiError({ code: 'NOT_FOUND', message: m.updateNotFoundOrForbidden() });
	return document;
}

/**
 * Changes a document's settings and/or draft; left out keeps a field. Refused (CONFLICT) when the
 * draft changed since `expectedDraftUpdatedAt`, when given.
 */
export async function updateConferenceDocument({
	id,
	draftContent,
	editorId,
	expectedDraftUpdatedAt,
	...settings
}: DocumentSettingsUpdate & {
	id: string;
	draftContent?: DocumentContent | null;
	editorId: string | null;
	expectedDraftUpdatedAt?: Date | null;
}) {
	await db.transaction(async (tx) => {
		const document = await lockDocument({ tx, id });
		if (
			expectedDraftUpdatedAt &&
			document.draftUpdatedAt.getTime() !== expectedDraftUpdatedAt.getTime()
		) {
			throw apiError({ code: 'CONFLICT', message: m.documentChangedMeanwhile() });
		}
		assertNotLockedStep(document);
		// a step keeps the settings of no document: only its title and text change
		const set = document.step ? { title: settings.title ?? undefined } : settingsSet(settings);
		await tx
			.update(schema.conferenceDocument)
			.set({
				...set,
				...(draftContent
					? { draftContent, draftUpdatedAt: new Date(), draftUpdatedById: editorId }
					: {})
			})
			.where(eq(schema.conferenceDocument.id, id));
	});
	conferenceDocumentPubsub.updated(id);
}

/** Puts the template's text and settings back into the draft (CONFLICT without a template). */
export async function resetConferenceDocumentToTemplate({
	id,
	editorId
}: {
	id: string;
	editorId: string | null;
}) {
	const document = await db.query.conferenceDocument.findFirst({
		where: { id },
		columns: { id: true },
		with: { template: true }
	});
	if (!document) throw apiError({ code: 'NOT_FOUND', message: m.updateNotFoundOrForbidden() });
	const template = document.template;
	if (!template) throw apiError({ code: 'CONFLICT', message: m.documentHasNoTemplate() });
	await db
		.update(schema.conferenceDocument)
		.set({
			title: template.title,
			guardiansSign: template.guardiansSign,
			draftContent: template.content,
			draftUpdatedAt: new Date(),
			draftUpdatedById: editorId
		})
		.where(eq(schema.conferenceDocument.id, id));
	conferenceDocumentPubsub.updated(id);
}

/** Deletes a document never published (CONFLICT once it has versions, and for a step). */
export async function deleteConferenceDocument(id: string) {
	const document = await db.query.conferenceDocument.findFirst({
		where: { id },
		columns: { step: true }
	});
	if (document?.step) throw apiError({ code: 'CONFLICT', message: m.documentStepNotRemovable() });
	try {
		await db
			.delete(schema.conferenceDocument)
			.where(whereRows({ table: schema.conferenceDocument, filter: { id } }));
	} catch (error) {
		if (isForeignKeyViolation(error)) {
			throw apiError({ code: 'CONFLICT', message: m.documentAlreadyPublished() });
		}
		throw error;
	}
	conferenceDocumentPubsub.removed();
}

/** Why a draft cannot be published, worded for the team; nothing when it can. */
function publishIssues({ content, kind }: { content: unknown; kind: DocumentKind }) {
	const parsed = documentContentSchemaFor(kind).safeParse(content);
	return parsed.success ? { content: parsed.data } : { issues: z.prettifyError(parsed.error) };
}

type LockedDocument = Awaited<ReturnType<typeof lockDocument>>;

/** The draft as it can be published; INVALID_INPUT naming what is wrong otherwise. */
function publishableContent(document: LockedDocument) {
	const checked = publishIssues({ content: document.draftContent, kind: document.kind });
	if (!checked.content)
		throw apiError({
			code: 'INVALID_INPUT',
			message: m.documentNotPublishable({ details: checked.issues })
		});
	return checked.content;
}

/** The current versions of the reference documents the content links; each must be published. */
async function pinnedReferences({
	tx,
	conferenceId,
	content
}: {
	tx: Tx;
	conferenceId: string;
	content: DocumentContent;
}) {
	const linkedIds = linkedDocumentIdsOf(content);
	if (linkedIds.length === 0) return [];
	const linked = await tx.query.conferenceDocument.findMany({
		where: { id: { in: linkedIds }, conferenceId, kind: 'REFERENCE', step: { isNull: true } },
		columns: { id: true },
		with: { currentVersion: { columns: { id: true, hash: true } } }
	});
	const pinned = linked.flatMap((doc) => (doc.currentVersion ? [doc.currentVersion] : []));
	if (pinned.length !== linkedIds.length)
		throw apiError({ code: 'INVALID_INPUT', message: m.documentLinkNotPublishedReference() });
	return pinned;
}

/** The next version of the document, made current. */
async function insertVersion({
	tx,
	document,
	content,
	pinned,
	requiresResign,
	editorId
}: {
	tx: Tx;
	document: LockedDocument;
	content: DocumentContent;
	pinned: readonly { id: string; hash: string }[];
	requiresResign: boolean;
	editorId: string | null;
}) {
	const facts = publishedFacts({
		content,
		kind: document.kind,
		guardiansSign: document.guardiansSign
	});
	const [{ last }] = await tx
		.select({ last: max(schema.conferenceDocumentVersion.number) })
		.from(schema.conferenceDocumentVersion)
		.where(eq(schema.conferenceDocumentVersion.documentId, document.id));
	const version = await tx
		.insert(schema.conferenceDocumentVersion)
		.values({
			documentId: document.id,
			number: (last ?? 0) + 1,
			title: document.title,
			content,
			hash: await versionHash({
				content,
				title: document.title,
				referencedHashes: pinned.map((v) => v.hash)
			}),
			requiresResign,
			needsGuardianSignature: facts.needsGuardianSignature,
			referencedVersionIds: pinned.map((v) => v.id),
			publishedById: editorId
		})
		.returning({ id: schema.conferenceDocumentVersion.id })
		.then(assertFirstEntryExists);
	await tx
		.update(schema.conferenceDocument)
		// whom it asks follows from its content, whether guardians sign it from its setting
		.set({ currentVersionId: version.id, ...facts })
		.where(eq(schema.conferenceDocument.id, document.id));
	return version;
}

/** Takes back the document's valid signatures: the new version wants signing again. */
function invalidateForNewVersion({
	tx,
	documentId,
	editorId
}: {
	tx: Tx;
	documentId: string;
	editorId: string | null;
}) {
	return tx
		.update(schema.documentSignature)
		.set({ invalidatedAt: new Date(), invalidatedReason: 'NEW_VERSION', invalidatedById: editorId })
		.where(
			and(
				eq(schema.documentSignature.documentId, documentId),
				isNull(schema.documentSignature.invalidatedAt)
			)
		)
		.returning({ id: schema.documentSignature.id });
}

/**
 * Publishes the draft as the document's next version. Links to reference documents pin their
 * current versions (each must be a published reference document of the conference). With
 * `requiresResign`, every valid signature of the document stops counting (`NEW_VERSION`).
 * Answers the new version's id.
 */
export async function publishConferenceDocument({
	id,
	requiresResign,
	editorId
}: {
	id: string;
	requiresResign: boolean;
	editorId: string | null;
}) {
	const { versionId, invalidated, superseded } = await db.transaction(async (tx) => {
		const document = await lockDocument({ tx, id });
		assertNotLockedStep(document);
		const content = publishableContent(document);
		const pinned = await pinnedReferences({ tx, conferenceId: document.conferenceId, content });
		const version = await insertVersion({
			tx,
			document,
			content,
			pinned,
			requiresResign,
			editorId
		});
		const invalidated = requiresResign
			? await invalidateForNewVersion({ tx, documentId: id, editorId })
			: [];
		const signatureIds = invalidated.map((s) => s.id);
		// a sheet the guardians signed for the old version completes nothing any more
		const superseded = await supersedeSheetsOf({ tx, signatureIds });
		return {
			versionId: version.id,
			invalidated: signatureIds,
			superseded
		};
	});
	conferenceDocumentVersionPubsub.created();
	conferenceDocumentPubsub.updated(id);
	if (invalidated.length > 0) {
		documentSignaturePubsub.updated(invalidated);
		// the statuses hear lists only
		documentSignaturePubsub.created();
	}
	if (superseded.length > 0) guardianSheetPubsub.updated(superseded);
	return versionId;
}

/** How many people hold a valid signature of the document. */
export async function validSignatureCount(documentId: string) {
	return db.$count(
		schema.documentSignature,
		and(
			eq(schema.documentSignature.documentId, documentId),
			isNull(schema.documentSignature.invalidatedAt)
		)
	);
}

/**
 * Puts the conference's documents in the order of `ids` (the list's, top first); others follow in
 * their present order, ids of other conferences are ignored.
 */
export async function reorderConferenceDocuments({
	conferenceId,
	ids
}: {
	conferenceId: string;
	ids: readonly string[];
}) {
	const changed = await db.transaction(async (tx) => {
		const current = await tx.query.conferenceDocument.findMany({
			where: { conferenceId },
			columns: {
				id: true,
				sortOrder: true,
				step: true,
				kind: true,
				needsGuardianSignature: true
			},
			orderBy: { sortOrder: 'asc', title: 'asc' }
		});
		const changes = sortOrderChanges({ current, wanted: ids });
		const orderOf = new Map(current.map((row) => [row.id, row.sortOrder]));
		for (const change of changes) orderOf.set(change.id, change.sortOrder);
		const issue = stepOrderIssue(
			current.toSorted((a, b) => (orderOf.get(a.id) ?? 0) - (orderOf.get(b.id) ?? 0))
		);
		if (issue) throw apiError({ code: 'INVALID_INPUT', message: stepOrderIssueText[issue]() });
		return writeSortOrders({ tx, table: schema.conferenceDocument, changes });
	});
	if (changed.length > 0) conferenceDocumentPubsub.updated(changed);
}
