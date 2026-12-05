import { assertFindFirstExists } from '@m1212e/rumble';
import { z } from 'zod';
import { db } from '#api/db/db';
import { enum_, object, schemaBuilder, type ApiContext } from '#api/rumble';
import { documentTemplatePubsub } from '#api/pubsub';
import { editorIdOf } from '#api/handlers/guidePage/guidePagePermissions';
import {
	assertCanManageDocumentTemplates,
	registerDocumentTemplateAbilities
} from './documentTemplatePermissions';
import {
	createDocumentTemplate,
	deleteDocumentTemplate,
	reorderDocumentTemplates,
	documentConditionArgSchema,
	documentContentArgSchema,
	documentTitleSchema,
	guardianTextSchema,
	updateDocumentTemplate
} from './documentTemplateService';

registerDocumentTemplateAbilities();

export const documentKindEnum = enum_({ tsName: 'documentKind' });
const documentParticipationEnum = enum_({ tsName: 'documentParticipation' });

const DocumentTemplateRef = object({ table: 'documentTemplate' });

async function readableTemplate({ ctx, id }: { ctx: ApiContext; id: string }) {
	return (await ctx.abilities.documentTemplate.filter('read')).merge({ where: { id } }).query
		.single;
}

type Subscriptions = Parameters<typeof documentTemplatePubsub.registerOnInstance>[0]['instance'];

function listenToTemplates(instance: Subscriptions) {
	for (const action of ['created', 'removed', 'updated'] as const) {
		documentTemplatePubsub.registerOnInstance({ instance, action });
	}
}

/** The settings arguments documents and templates share. */
export function documentSettingsArgs(
	t: Parameters<Parameters<typeof schemaBuilder.mutationFields>[0]>[0]
) {
	return {
		title: t.arg.string().validate(documentTitleSchema.nullish()),
		audience: t.arg({ type: [documentParticipationEnum] }),
		condition: t.arg({ type: 'JSON' }).validate(documentConditionArgSchema.nullish()),
		needsGuardianSignature: t.arg.boolean(),
		guardianCount: t.arg.int().validate(z.union([z.literal(1), z.literal(2)]).nullish()),
		guardianText: t.arg.string().validate(guardianTextSchema.nullish())
	};
}

schemaBuilder.queryFields((t) => ({
	documentTemplates: t.drizzleField({
		description:
			'The global application documents, which new conferences copy. For system admins and the content roles of any conference (empty otherwise).',
		type: [DocumentTemplateRef],
		smartSubscription: true,
		subscribe: listenToTemplates,
		resolve: async (query, _root, _args, ctx) =>
			db.query.documentTemplate.findMany(
				query({
					...(await ctx.abilities.documentTemplate.filter('read')).query.many,
					orderBy: { sortOrder: 'asc', title: 'asc' }
				})
			)
	})
}));

schemaBuilder.mutationFields((t) => ({
	createDocumentTemplate: t.drizzleField({
		description: 'Adds an empty global document. System admins only (FORBIDDEN otherwise).',
		type: DocumentTemplateRef,
		args: {
			title: t.arg.string({ required: true }).validate(documentTitleSchema),
			kind: t.arg({ type: documentKindEnum, required: true })
		},
		resolve: async (query, _root, args, ctx) => {
			assertCanManageDocumentTemplates(ctx);
			const id = await createDocumentTemplate({ ...args, editorId: editorIdOf(ctx) });
			return db.query.documentTemplate
				.findFirst(query(await readableTemplate({ ctx, id })))
				.then(assertFindFirstExists);
		}
	}),

	updateDocumentTemplate: t.drizzleField({
		description:
			'Changes a global document; left out keeps a field. Conferences that copied it keep their copy. System admins only (FORBIDDEN otherwise).',
		type: DocumentTemplateRef,
		args: {
			id: t.arg.id({ required: true }),
			...documentSettingsArgs(t),
			content: t.arg({ type: 'JSON' }).validate(documentContentArgSchema.nullish())
		},
		resolve: async (query, _root, args, ctx) => {
			assertCanManageDocumentTemplates(ctx);
			await updateDocumentTemplate({ ...args, editorId: editorIdOf(ctx) });
			return db.query.documentTemplate
				.findFirst(query(await readableTemplate({ ctx, id: args.id })))
				.then(assertFindFirstExists);
		}
	}),

	deleteDocumentTemplate: t.field({
		description:
			'Deletes a global document; conferences keep their copies. System admins only (FORBIDDEN otherwise).',
		type: 'Boolean',
		args: { id: t.arg.id({ required: true }) },
		resolve: async (_root, args, ctx) => {
			assertCanManageDocumentTemplates(ctx);
			await deleteDocumentTemplate(args.id);
			return true;
		}
	}),

	reorderDocumentTemplates: t.field({
		description:
			'Puts the global documents in the order of `ids`, top first; others follow in their present order. System admins only (FORBIDDEN otherwise).',
		type: 'Boolean',
		args: { ids: t.arg.idList({ required: true }) },
		resolve: async (_root, args, ctx) => {
			assertCanManageDocumentTemplates(ctx);
			await reorderDocumentTemplates(args.ids.map(String));
			return true;
		}
	})
}));
