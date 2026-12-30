import { validated } from '#api/services/argSchemas';
import { mutationField, implementObject } from '#api/rumble';
import { downloadUrl, pendingUploadUrl, requestUpload } from './storedFileService';
import { assertCanUploadFile, registerStoredFileAbilities } from './storedFilePermissions';
import { uploadArgsSchema } from './fileSources';

registerStoredFileAbilities();

// Rows reach their files through relations (`conference.logoFile`, `resolution.file`, …), and a
// file's `url` is a presigned URL of the bucket: the read rules in `storedFilePermissions.ts` decide
// who gets one. `fileSources.ts` lists every file there is.

const StoredFileRef = implementObject({
	table: 'storedFile',
	fields: (t) => ({
		url: t.field({
			description:
				'The file straight from the bucket; the URL stays the same for hours, so it caches.',
			type: 'String',
			resolve: ({ parent: file }) => downloadUrl(file)
		}),
		uploadUrl: t.field({
			description:
				'Where the browser PUTs the file, with its `Content-Type`; valid for minutes. Null once the file has arrived.',
			type: 'String',
			nullable: true,
			resolve: ({ parent: file }) => pendingUploadUrl(file)
		})
	})
});

mutationField('requestFileUpload', {
	description:
		'Records an upload of one file for the field `field` of a `kind` row of the conference (`conference`/`logo`, `place`/`sitePlan`, `resolution`/`content`, …) and answers with the file: its `id` goes into the mutation saving the row (`logoFileId`, …), its `uploadUrl` is where the bytes go. Only who may set that field may upload (FORBIDDEN otherwise), and only an allowed type and size (INVALID_INPUT otherwise, as for a field that takes no file).',
	type: StoredFileRef,
	args: {
		conferenceId: 'ID',
		kind: 'String',
		field: 'String',
		fileName: { type: 'String', description: 'The name downloads get; blank for none.' },
		mimeType: 'String',
		size: { type: 'Int', description: 'In bytes; the upload has to match.' }
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const request = validated({ args: sent, whole: uploadArgsSchema });
		const { uploaderId } = await assertCanUploadFile({
			ctx,
			conferenceId: request.conferenceId,
			source: request.source
		});
		const id = await requestUpload({ request, uploaderId });

		return id;
	}
});
