import { validated } from '#api/services/argSchemas';
import { mutationField, liveQueryField, objectType, databaseEnum } from '#api/rumble';
import { assertCanExportPersonalData } from './personalDataExportPermissions';
import {
	exportDownloadUrl,
	exportLocaleSchema,
	exportsOf,
	requestExport
} from './personalDataExportService';

// Data exports under GDPR Art. 15 (`docs/architecture/data-export.md`): system admins only.

const statusEnum = databaseEnum('personalDataExportStatus');

const PersonalDataExportRef = objectType('PersonalDataExport', {
	description:
		'An export of everything stored about a person (GDPR Art. 15): a ZIP of their data as JSON, their files and a readable PDF, built in the background and downloadable for a few days.',
	fields: {
		id: 'ID',
		createdAt: 'DateTime',
		locale: { type: 'String', description: 'The language of the readable report.' },
		status: statusEnum,
		finishedAt: { type: 'DateTime', nullable: true },
		expiresAt: {
			type: 'DateTime',
			nullable: true,
			description: 'From then on the archive is gone.'
		},
		downloadedAt: {
			type: 'DateTime',
			nullable: true,
			description: 'When a download link was last handed out.'
		},
		requestedByName: {
			type: 'String',
			nullable: true,
			description: 'The admin who asked for it; null once their account is gone.'
		}
	}
});

liveQueryField(['personalDataExport'])('personalDataExports', {
	description:
		'The data exports of a person, the latest first. FORBIDDEN unless the caller is a system admin acting as themselves.',
	type: [PersonalDataExportRef],
	args: { userId: 'ID' },
	resolve: async ({ args: { userId }, context: ctx }) => {
		assertCanExportPersonalData(ctx);
		return exportsOf(userId);
	}
});

mutationField('requestPersonalDataExport', {
	description:
		'Starts an export of everything stored about the person, its readable report in `locale`, and answers its id; it is built in the background (`personalDataExports`). FORBIDDEN unless the caller is a system admin acting as themselves, NOT_FOUND for an unknown account, CONFLICT while one of theirs is being built.',
	type: 'ID',
	args: { userId: 'ID', locale: 'String' },
	resolve: async ({ args: sent, context: ctx }) => {
		const { userId, locale } = validated({ args: sent, each: { locale: exportLocaleSchema } });
		const { callerId } = assertCanExportPersonalData(ctx);
		return requestExport({ subjectUserId: userId, requestedById: callerId, locale });
	}
});

mutationField('personalDataExportDownloadUrl', {
	description:
		'A short-lived download URL of a ready export, recording that it was handed out. FORBIDDEN unless the caller is a system admin acting as themselves, CONFLICT once it expired.',
	type: 'String',
	args: { id: 'ID' },
	resolve: async ({ args: { id }, context: ctx }) => {
		assertCanExportPersonalData(ctx);
		return exportDownloadUrl(id);
	}
});
