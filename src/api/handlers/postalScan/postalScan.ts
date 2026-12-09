import { z } from 'zod';
import { enum_, object, query, schemaBuilder } from '#api/rumble';
import { keptOutcomeSchema } from '#lib/paperScan/intake/rescan';
import { ensureUploadComplete } from '#api/handlers/storedFile/storedFileService';
import type { SheetPage } from '#lib/documents/guardianSheet';
import {
	assertCanDeletePostalScan,
	assertCanImportPostalScan,
	mayLookUpSheetPage,
	registerPostalScanAbilities
} from './postalScanPermissions';
import {
	deletePostalScan,
	importArgsSchema,
	knownReadings,
	printedPage
} from './postalScanService';
import { checkPageCodeHere } from './pageCode';
import { takeInPage } from './takeInPage';

registerPostalScanAbilities();

object({ table: 'postalScan' });
query({ table: 'postalScan' });

const postalScanSourceEnum = enum_({ tsName: 'postalScanSource' });
/** A line read off a scan: written on, empty, or not read with certainty (`FieldState`). */
const readingStateEnum = schemaBuilder.enumType('ReadingState', {
	values: ['yes', 'no', 'unclear'] as const
});

/** A line read off a page; `field` is any the printed codes name. */
const PaperReadingInput = schemaBuilder.inputType('PaperReadingInput', {
	fields: (t) => ({
		field: t.string({ required: true }),
		state: t.field({ type: readingStateEnum, required: true })
	})
});

/** What became of a page (`KeptOutcome`). */
const PostalScanOutcome = schemaBuilder.enumType('PostalScanOutcome', {
	description:
		'`stored`: kept. `replaced`: kept in place of an earlier scan of the page, which said less. `known`: that one says as much already. `differs`: something there before is missing now; the earlier scan stays.',
	values: keptOutcomeSchema.options
});

const GuardianSheetPageRef = schemaBuilder.objectRef<SheetPage>('GuardianSheetPage');
GuardianSheetPageRef.implement({
	description:
		"A guardian sheet's signature page, as its printed code names it: whose sheet, for how many guardians, and the document signed on it.",
	fields: (t) => ({
		id: t.id({ resolve: ({ sheetId, documentId }) => `${sheetId}.${documentId}` }),
		userId: t.id({ resolve: ({ userId }) => userId }),
		conferenceId: t.id({ resolve: ({ conferenceId }) => conferenceId }),
		sheetId: t.id({ resolve: ({ sheetId }) => sheetId }),
		documentId: t.id({ resolve: ({ documentId }) => documentId }),
		guardianCount: t.int({ resolve: ({ guardianCount }) => guardianCount })
	})
});

schemaBuilder.queryFields((t) => ({
	guardianSheetPage: t.field({
		description:
			"The guardian sheet's page a scanned code (or its link) names, checked here: whose it is and what to read off it. Null for a code that is forged, of another kind, of a sheet gone, or of a conference where the caller does not take in scans (`manageParticipants`).",
		type: GuardianSheetPageRef,
		nullable: true,
		args: { code: t.arg.string({ required: true }) },
		validate: z.looseObject({ code: z.string().max(4000) }),
		resolve: async (_root, { code }, ctx) => {
			ctx.mustBeLoggedIn();
			const checked = await checkPageCodeHere(code);
			const page = checked?.valid ? checked.page : null;
			if (!page) return null;
			return (await mayLookUpSheetPage({ ctx, conferenceId: page.conferenceId })) ? page : null;
		}
	})
}));

schemaBuilder.mutationFields((t) => ({
	importPostalScan: t.field({
		description:
			"Keeps an uploaded file (`postalScan`/`scan`) as the scan of one page of a person's guardian sheet (participant care) and takes in what was read off it, unattended. `code` is the code printed on the page, which says which page it is: the same paper scanned again is kept only if it says more. It has to be one of this person's codes in this conference (INVALID_INPUT otherwise); without one the page is named by its file (`contentKey`, the file's SHA-256 and the page's number). `readings` is null when the fields were not readable; `source` is UPLOAD, FOLDER or CAMERA. Asked without `fileId` first, so nothing is uploaded in vain: null then means that the file is needed, and nothing was changed. Somebody without a part in the conference answers NOT_FOUND.",
		type: PostalScanOutcome,
		nullable: true,
		validate: importArgsSchema,
		args: {
			conferenceId: t.arg.id({ required: true }),
			userId: t.arg.id({ required: true }),
			fileId: t.arg.id(),
			source: t.arg({ type: postalScanSourceEnum, required: true }),
			code: t.arg.string(),
			contentKey: t.arg.string({ required: true }),
			readings: t.arg({ type: [PaperReadingInput] })
		},
		resolve: async (_root, args, ctx) => {
			const { fileId } = args;
			const { participantId, uploaderId } = await assertCanImportPostalScan({
				...args,
				ctx,
				fileId
			});
			if (fileId) await ensureUploadComplete(fileId);
			return takeInPage({
				participantId,
				storeFile: async () => fileId,
				source: args.source,
				page: await printedPage(args),
				readings: args.readings ? knownReadings(args.readings) : null,
				uploadedById: uploaderId
			});
		}
	}),

	deletePostalScan: t.field({
		description: 'Deletes a scan of somebody’s application documents (participant care).',
		type: 'Boolean',
		args: { id: t.arg.id({ required: true }) },
		resolve: async (_root, { id }, ctx) => {
			await assertCanDeletePostalScan({ ctx, id });
			await deletePostalScan(id);
			return true;
		}
	})
}));
