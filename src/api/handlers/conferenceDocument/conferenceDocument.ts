import { assertFindFirstExists } from '@m1212e/rumble';
import { db } from '#api/db/db';
import { enum_, object, schemaBuilder, type ApiContext } from '#api/rumble';
import { conferenceDocumentPubsub, conferenceDocumentVersionPubsub } from '#api/pubsub';
import { editorIdOf } from '#api/handlers/guidePage/guidePagePermissions';
import {
	documentKindEnum,
	documentSettingsArgs
} from '#api/handlers/documentTemplate/documentTemplate';
import {
	documentContentArgSchema,
	documentTitleSchema
} from '#api/handlers/documentTemplate/documentTemplateService';
import {
	assertCanCreateConferenceDocument,
	assertCanDeleteConferenceDocument,
	assertCanEditConferenceDocument,
	registerConferenceDocumentAbilities
} from './conferenceDocumentPermissions';
import {
	addDocumentsFromTemplates,
	createConferenceDocument,
	deleteConferenceDocument,
	publishConferenceDocument,
	reorderConferenceDocuments,
	resetConferenceDocumentToTemplate,
	updateConferenceDocument,
	validSignatureCount
} from './conferenceDocumentService';
import { hasTeamPermission } from '#api/services/authHelper/rules';

registerConferenceDocumentAbilities();

/** Which fixed step of the participants' flow a document row stands for; null for a document. */
enum_({ tsName: 'documentStep' });

const ConferenceDocumentRef = object({
	table: 'conferenceDocument',
	adjust: (t) => ({
		validSignatureCount: t.int({
			description:
				'How many people hold a valid signature of it, which publishing with `requiresResign` would invalidate. Null for anyone without `editConferenceContent`.',
			nullable: true,
			resolve: async (document, _args, ctx) => {
				// The parent holds only the columns the query selected.
				const row = await db.query.conferenceDocument.findFirst({
					where: { id: document.id },
					columns: { conferenceId: true }
				});
				if (!row) return null;
				const allowed = await hasTeamPermission({
					ctx,
					conferenceId: row.conferenceId,
					permission: 'editConferenceContent'
				});
				return allowed ? validSignatureCount(document.id) : null;
			}
		})
	})
});
object({ table: 'conferenceDocumentVersion' });

async function readableDocument({ ctx, id }: { ctx: ApiContext; id: string }) {
	return (await ctx.abilities.conferenceDocument.filter('read')).merge({ where: { id } }).query
		.single;
}

/** Checks the caller may edit the document, edits it as them, and answers it through their `read`. */
async function editDocument({
	ctx,
	id,
	edit
}: {
	ctx: ApiContext;
	id: string;
	edit: (editorId: string | null) => Promise<unknown>;
}) {
	await assertCanEditConferenceDocument({ ctx, id });
	await edit(editorIdOf(ctx));
	return readableDocument({ ctx, id });
}

type Subscriptions = Parameters<typeof conferenceDocumentPubsub.registerOnInstance>[0]['instance'];

function listenToDocuments(instance: Subscriptions) {
	for (const action of ['created', 'removed', 'updated'] as const) {
		conferenceDocumentPubsub.registerOnInstance({ instance, action });
	}
	conferenceDocumentVersionPubsub.registerOnInstance({ instance, action: 'created' });
}

schemaBuilder.queryFields((t) => ({
	conferenceDocuments: t.drizzleField({
		description:
			"A conference's application documents in their order: what people sign, and the reference documents (terms) they link. The draft is for the content roles only.",
		type: [ConferenceDocumentRef],
		args: { conferenceId: t.arg.id({ required: true }) },
		smartSubscription: true,
		subscribe: listenToDocuments,
		resolve: async (query, _root, args, ctx) =>
			db.query.conferenceDocument.findMany(
				query({
					...(await ctx.abilities.conferenceDocument.filter('read')).merge({
						where: { conferenceId: args.conferenceId }
					}).query.many,
					orderBy: { sortOrder: 'asc', title: 'asc' }
				})
			)
	})
}));

schemaBuilder.mutationFields((t) => ({
	createConferenceDocument: t.drizzleField({
		description:
			'Adds an empty document to a conference, unpublished. For whoever holds `editConferenceContent` there (FORBIDDEN otherwise).',
		type: ConferenceDocumentRef,
		args: {
			conferenceId: t.arg.id({ required: true }),
			title: t.arg.string({ required: true }).validate(documentTitleSchema),
			kind: t.arg({ type: documentKindEnum, required: true })
		},
		resolve: async (query, _root, args, ctx) => {
			await assertCanCreateConferenceDocument({ ctx, conferenceId: args.conferenceId });
			const id = await createConferenceDocument({ ...args, editorId: editorIdOf(ctx) });
			return db.query.conferenceDocument
				.findFirst(query(await readableDocument({ ctx, id })))
				.then(assertFindFirstExists);
		}
	}),

	addConferenceDocumentsFromTemplates: t.drizzleField({
		description:
			'Copies global documents into a conference as unpublished drafts and answers them. For whoever holds `editConferenceContent` there (FORBIDDEN otherwise).',
		type: [ConferenceDocumentRef],
		args: {
			conferenceId: t.arg.id({ required: true }),
			templateIds: t.arg.idList({ required: true })
		},
		resolve: async (query, _root, args, ctx) => {
			await assertCanCreateConferenceDocument({ ctx, conferenceId: args.conferenceId });
			const ids = await addDocumentsFromTemplates({
				conferenceId: args.conferenceId,
				templateIds: args.templateIds.map(String)
			});
			return db.query.conferenceDocument.findMany(
				query(
					(await ctx.abilities.conferenceDocument.filter('read')).merge({
						where: { id: { in: ids } }
					}).query.many
				)
			);
		}
	}),

	updateConferenceDocument: t.drizzleField({
		description:
			"Changes a document's settings and/or draft; left out keeps a field. Published versions stay as they are until the next publish. CONFLICT when the draft changed since `expectedDraftUpdatedAt`. For the content roles (NOT_FOUND otherwise).",
		type: ConferenceDocumentRef,
		args: {
			id: t.arg.id({ required: true }),
			...documentSettingsArgs(t),
			draftContent: t.arg({ type: 'JSON' }).validate(documentContentArgSchema.nullish()),
			expectedDraftUpdatedAt: t.arg({
				type: 'DateTime',
				description: 'The `draftUpdatedAt` the editor last saw.'
			})
		},
		resolve: async (query, _root, args, ctx) => {
			const readable = await editDocument({
				ctx,
				id: args.id,
				edit: (editorId) => updateConferenceDocument({ ...args, editorId })
			});
			return db.query.conferenceDocument.findFirst(query(readable)).then(assertFindFirstExists);
		}
	}),

	resetConferenceDocumentToTemplate: t.drizzleField({
		description:
			"Puts the global template's text and settings back into the draft (CONFLICT for a document not copied from one). For the content roles (NOT_FOUND otherwise).",
		type: ConferenceDocumentRef,
		args: { id: t.arg.id({ required: true }) },
		resolve: async (query, _root, args, ctx) => {
			const readable = await editDocument({
				ctx,
				id: args.id,
				edit: (editorId) => resetConferenceDocumentToTemplate({ id: args.id, editorId })
			});
			return db.query.conferenceDocument.findFirst(query(readable)).then(assertFindFirstExists);
		}
	}),

	publishConferenceDocument: t.drizzleField({
		description:
			'Publishes the draft as the next version (INVALID_INPUT when it is not complete, or links a reference document that is not published). With `requiresResign` every earlier signature of the document stops counting and its signers sign again. For the content roles (NOT_FOUND otherwise).',
		type: ConferenceDocumentRef,
		args: {
			id: t.arg.id({ required: true }),
			requiresResign: t.arg.boolean({ required: true })
		},
		resolve: async (query, _root, args, ctx) => {
			const readable = await editDocument({
				ctx,
				id: args.id,
				edit: (editorId) => publishConferenceDocument({ ...args, editorId })
			});
			return db.query.conferenceDocument.findFirst(query(readable)).then(assertFindFirstExists);
		}
	}),

	deleteConferenceDocument: t.field({
		description:
			'Deletes a document that was never published (CONFLICT once it was). For the content roles (NOT_FOUND otherwise).',
		type: 'Boolean',
		args: { id: t.arg.id({ required: true }) },
		resolve: async (_root, args, ctx) => {
			await assertCanDeleteConferenceDocument({ ctx, id: args.id });
			await deleteConferenceDocument(args.id);
			return true;
		}
	}),

	reorderConferenceDocuments: t.field({
		description:
			"Puts a conference's documents in the order of `ids`, top first (participants sign in this order); others follow in their present order. For whoever holds `editConferenceContent` there (FORBIDDEN otherwise).",
		type: 'Boolean',
		args: {
			conferenceId: t.arg.id({ required: true }),
			ids: t.arg.idList({ required: true })
		},
		resolve: async (_root, args, ctx) => {
			await assertCanCreateConferenceDocument({ ctx, conferenceId: args.conferenceId });
			await reorderConferenceDocuments({
				conferenceId: args.conferenceId,
				ids: args.ids.map(String)
			});
			return true;
		}
	})
}));
