import { enum_, schemaBuilder } from '#api/rumble';
import { personalDataExportPubsub } from '#api/pubsub';
import { assertCanExportPersonalData } from './personalDataExportPermissions';
import {
	exportDownloadUrl,
	exportLocaleSchema,
	exportsOf,
	requestExport
} from './personalDataExportService';

// Data exports under GDPR Art. 15 (`docs/architecture/data-export.md`): system admins only.

const statusEnum = enum_({ tsName: 'personalDataExportStatus' });

const PersonalDataExportRef = schemaBuilder.simpleObject('PersonalDataExport', {
	description:
		'An export of everything stored about a person (GDPR Art. 15): a ZIP of their data as JSON, their files and a readable PDF, built in the background and downloadable for a few days.',
	fields: (t) => ({
		id: t.id(),
		createdAt: t.field({ type: 'DateTime' }),
		locale: t.string({ description: 'The language of the readable report.' }),
		status: t.field({ type: statusEnum }),
		finishedAt: t.field({ type: 'DateTime', nullable: true }),
		expiresAt: t.field({
			type: 'DateTime',
			nullable: true,
			description: 'From then on the archive is gone.'
		}),
		downloadedAt: t.field({
			type: 'DateTime',
			nullable: true,
			description: 'When a download link was last handed out.'
		}),
		requestedByName: t.string({
			nullable: true,
			description: 'The admin who asked for it; null once their account is gone.'
		})
	})
});

schemaBuilder.queryFields((t) => ({
	personalDataExports: t.field({
		description:
			'The data exports of a person, the latest first. FORBIDDEN unless the caller is a system admin acting as themselves.',
		type: [PersonalDataExportRef],
		args: { userId: t.arg.id({ required: true }) },
		smartSubscription: true,
		subscribe: (instance) => {
			for (const action of ['created', 'removed', 'updated'] as const) {
				personalDataExportPubsub.registerOnInstance({ instance, action });
			}
		},
		resolve: async (_root, { userId }, ctx) => {
			assertCanExportPersonalData(ctx);
			return exportsOf(userId);
		}
	})
}));

schemaBuilder.mutationFields((t) => ({
	requestPersonalDataExport: t.field({
		description:
			'Starts an export of everything stored about the person, its readable report in `locale`, and answers its id; it is built in the background (`personalDataExports`). FORBIDDEN unless the caller is a system admin acting as themselves, NOT_FOUND for an unknown account, CONFLICT while one of theirs is being built.',
		type: 'ID',
		args: {
			userId: t.arg.id({ required: true }),
			locale: t.arg.string({ required: true }).validate(exportLocaleSchema)
		},
		resolve: async (_root, { userId, locale }, ctx) => {
			const { callerId } = assertCanExportPersonalData(ctx);
			return requestExport({ subjectUserId: userId, requestedById: callerId, locale });
		}
	}),

	personalDataExportDownloadUrl: t.field({
		description:
			'A short-lived download URL of a ready export, recording that it was handed out. FORBIDDEN unless the caller is a system admin acting as themselves, CONFLICT once it expired.',
		type: 'String',
		args: { id: t.arg.id({ required: true }) },
		resolve: async (_root, { id }, ctx) => {
			assertCanExportPersonalData(ctx);
			return exportDownloadUrl(id);
		}
	})
}));
