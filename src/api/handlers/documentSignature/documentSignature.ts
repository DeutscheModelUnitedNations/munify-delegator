import { assertFindFirstExists } from '@m1212e/rumble';
import { z } from 'zod';
import { GUARDIAN_NAME_MAX } from '#lib/documents/guardianSheet';
import { db } from '#api/db/db';
import { enum_, object, schemaBuilder, type ApiContext } from '#api/rumble';
import { m } from '#lib/paraglide/messages';
import {
	conferenceDocumentVersionPubsub,
	conferenceParticipantPubsub,
	conferencePubsub,
	conferenceSupervisorPubsub,
	delegationMemberPubsub,
	documentProgressPubsub,
	documentSignaturePubsub,
	guardianSheetPubsub,
	guardianSheetReadingPubsub,
	participantDocumentReviewPubsub,
	singleParticipantPubsub,
	userPubsub
} from '#api/pubsub';
import { rawAnswersSchema } from '#lib/documents/answers';
import { signatureStrokesSchema } from '#lib/documents/signature';
import { logger } from '#lib/logger';
import {
	assertCanActOnOwnDocuments,
	assertCanDownloadGuardianSheet,
	assertCanManageDocumentsOf,
	assertCanManageSignature,
	assertCanSetGuardianReading,
	assertCanSignDocument,
	readableStatusParticipants,
	assertOwnParticipant,
	registerDocumentSignatureAbilities
} from './documentSignaturePermissions';
import {
	documentSituation,
	invalidateSignatureByTeam,
	recordPaperSignature,
	saveDocumentProgress,
	setDocumentReview,
	signDocument
} from './documentSignatureService';
import { issueGuardianSheet, setGuardianReading } from './guardianSheetService';
import {
	documentStatusesOf,
	documentTodoOf,
	type DocumentStatusEntry
} from './documentStatusService';
import { assertTeamPermission } from '#api/services/authHelper/rules';

registerDocumentSignatureAbilities();

/** A signature the caller just wrote, through their `read` ability. */
const readableSignature = async ({ ctx, id }: { ctx: ApiContext; id: string }) =>
	(await ctx.abilities.documentSignature.filter('read')).merge({ where: { id } }).query.single;

const DocumentSignatureRef = object({ table: 'documentSignature' });
const DocumentProgressRef = object({ table: 'documentProgress' });
object({ table: 'documentSignatureScan' });
object({ table: 'documentSignatureChange' });
const GuardianSheetRef = object({ table: 'guardianSheet' });
const GuardianSheetDownloaderEnum = schemaBuilder.enumType('GuardianSheetDownloader', {
	values: ['OWN', 'SUPERVISOR', 'TEAM'] as const
});
object({ table: 'guardianSheetSignature' });
const GuardianSheetReadingRef = object({ table: 'guardianSheetReading' });
const guardianReadingValueEnum = enum_({ tsName: 'guardianReadingValue' });
const documentReviewEnum = enum_({ tsName: 'documentReview' });
object({ table: 'participantDocumentReview' });

const guardianNamesSchema = z.looseObject({
	guardianNames: z
		.array(
			z
				.string()
				.trim()
				.min(1)
				.max(GUARDIAN_NAME_MAX, {
					error: () => m.guardianSheetNameTooLong({ max: GUARDIAN_NAME_MAX })
				})
		)
		.min(1, { error: () => m.guardianSheetNamesCount() })
		.max(2, { error: () => m.guardianSheetNamesCount() })
});

type Situation = Awaited<ReturnType<typeof documentSituation>>;

const DocumentSituationRef = schemaBuilder.objectRef<Situation>('DocumentSituation').implement({
	description:
		"What the caller's application documents depend on in one conference: whether they are unlocked, what the caller takes part as and whether they are a minor then, and what the placeholders print for them.",
	fields: (t) => ({
		unlocked: t.exposeBoolean('unlocked', {
			description: 'The team unlocked the documents for signing.'
		}),
		participation: t.string({
			description:
				'DELEGATE, SINGLE or SUPERVISOR (attending supervisors only); null for anyone who signs nothing.',
			nullable: true,
			resolve: (situation) => situation.participation
		}),
		minor: t.boolean({
			description:
				"Below the conference's age of majority on its first day, or without a birthday; null without a participation.",
			nullable: true,
			resolve: (situation) => situation.minor
		}),
		birthdayKnown: t.exposeBoolean('birthdayKnown', {
			description: 'Without a birthday nothing can be signed: the questions depend on the age.'
		}),
		placeholders: t.field({
			type: 'JSON',
			description: 'What each placeholder prints, by name (`Name`, `Geburtsdatum`, …).',
			resolve: (situation) => situation.placeholders
		})
	})
});

function requestFacts(ctx: ApiContext) {
	let ip: string | null = null;
	try {
		ip = ctx.event.getClientAddress();
	} catch (error) {
		logger.debug('No client address for a signature', error);
	}
	return { ip, userAgent: ctx.event.request.headers.get('user-agent') };
}

const progressSchema = z.looseObject({ answers: rawAnswersSchema });

const signSchema = z.looseObject({
	answers: rawAnswersSchema,
	signerName: z.string().trim().min(1).max(300),
	strokes: signatureStrokesSchema.nullish()
});

schemaBuilder.queryFields((t) => ({
	guardianSheetDownloader: t.field({
		description:
			'Who downloads the guardian sheet, for its download route, which renders it then: the person it is for (OWN) or a supervisor of theirs (SUPERVISOR), whose first download fixes their answers (`resetMyDocuments` is refused from then on), or participant care and whoever impersonates (TEAM). NOT_FOUND otherwise, also for an AI assistant.',
		type: GuardianSheetDownloaderEnum,
		args: { conferenceId: t.arg.id({ required: true }), sheetId: t.arg.id({ required: true }) },
		resolve: (_root, args, ctx) =>
			assertCanDownloadGuardianSheet({
				ctx,
				conferenceId: String(args.conferenceId),
				sheetId: String(args.sheetId)
			})
	}),

	documentSituationOf: t.field({
		description:
			"What a person's documents depend on (`DocumentSituation`), for participant care recording a paper signature. NOT_FOUND for anyone else.",
		type: DocumentSituationRef,
		args: { participantId: t.arg.id({ required: true }) },
		resolve: async (_root, args, ctx) => {
			const participantId = String(args.participantId);
			await assertCanManageDocumentsOf({ ctx, participantId });
			return documentSituation(participantId);
		}
	}),

	myDocumentSituation: t.field({
		description:
			"What the caller's documents in the conference depend on (`DocumentSituation`). NOT_FOUND without a part there.",
		type: DocumentSituationRef,
		args: { conferenceId: t.arg.id({ required: true }) },
		smartSubscription: true,
		// the caller's details print in the placeholders; the conference's in the rest
		subscribe: (subscriptions, _root, args, ctx) => {
			documentSignaturePubsub.registerOnInstance({ instance: subscriptions, action: 'created' });
			const userId = ctx.oidc.user?.sub;
			if (userId)
				userPubsub.registerOnInstance({
					instance: subscriptions,
					action: 'updated',
					primaryKeyValue: userId
				});
			conferencePubsub.registerOnInstance({
				instance: subscriptions,
				action: 'updated',
				primaryKeyValue: String(args.conferenceId)
			});
		},
		resolve: async (_root, args, ctx) =>
			documentSituation(await assertOwnParticipant({ ctx, conferenceId: args.conferenceId }))
	})
}));

const DocumentStatusEntryRef = schemaBuilder
	.objectRef<DocumentStatusEntry>('DocumentStatusEntry')
	.implement({
		description:
			"Where a person stands with one published document: NOT_REQUIRED, OPEN, IN_PROGRESS, RESIGN (a signature taken back), AWAITING_GUARDIAN (a minor's guardian sheet is not complete), PROBLEM (marked by the team) or COMPLETE.",
		fields: (t) => ({
			participantId: t.exposeID('participantId'),
			documentId: t.exposeID('documentId'),
			status: t.exposeString('status'),
			guardiansSign: t.exposeBoolean('guardiansSign', {
				description:
					"The person's guardians sign this document too, on their guardian sheet: they are a minor and the document asks for guardians."
			})
		})
	});

const DocumentTodoRef = schemaBuilder
	.objectRef<Awaited<ReturnType<typeof documentTodoOf>>>('DocumentTodo')
	.implement({
		description: "What waits for participant care in a conference's application documents.",
		fields: (t) => ({
			unclearGuardianSheets: t.exposeInt('unclearGuardianSheets', {
				description: 'Current guardian sheets with a signature nobody could read yet.'
			}),
			failedDocumentPdfs: t.exposeInt('failedDocumentPdfs', {
				description: 'Signatures signed in the app over an hour ago whose PDF could not be made.'
			})
		})
	});

schemaBuilder.queryFields((t) => ({
	documentTodo: t.field({
		description:
			"What waits for participant care in the conference's application documents (team members who manage participants).",
		type: DocumentTodoRef,
		args: { conferenceId: t.arg.id({ required: true }) },
		smartSubscription: true,
		subscribe: (subscriptions) => {
			// the sweep announces the PDFs it made as `created` too
			for (const table of [
				guardianSheetReadingPubsub,
				participantDocumentReviewPubsub,
				guardianSheetPubsub,
				documentSignaturePubsub
			])
				for (const action of ['created', 'removed'] as const)
					table.registerOnInstance({ instance: subscriptions, action });
		},
		resolve: async (_root, args, ctx) => {
			const conferenceId = String(args.conferenceId);
			await assertTeamPermission({ ctx, conferenceId, permission: 'manageParticipants' });
			return documentTodoOf(conferenceId);
		}
	}),

	documentStatuses: t.field({
		description:
			"Every published document's status per person in a conference, from signatures, saved answers, the current guardian sheet and the team's reviews: everybody's for the team, otherwise the caller's own and their students'. `participantIds` narrows it.",
		type: [DocumentStatusEntryRef],
		args: {
			conferenceId: t.arg.id({ required: true }),
			participantIds: t.arg.idList()
		},
		smartSubscription: true,
		// rumble announces updates per row only: writes that change a status announce `created` too
		// (a changed birthday, conference start or age of majority through `recheckSignedDetails`);
		// a person's part comes and goes with its rows
		subscribe: (subscriptions) => {
			for (const table of [
				documentSignaturePubsub,
				documentProgressPubsub,
				guardianSheetPubsub,
				guardianSheetReadingPubsub,
				participantDocumentReviewPubsub,
				conferenceDocumentVersionPubsub,
				conferenceParticipantPubsub,
				delegationMemberPubsub,
				singleParticipantPubsub,
				conferenceSupervisorPubsub
			]) {
				for (const action of ['created', 'removed'] as const)
					table.registerOnInstance({ instance: subscriptions, action });
			}
		},
		resolve: async (_root, args, ctx) => {
			const conferenceId = String(args.conferenceId);
			const readable = await readableStatusParticipants({ ctx, conferenceId });
			const asked = args.participantIds?.map(String);
			const participantIds =
				readable === undefined
					? asked
					: asked
						? asked.filter((id) => readable.includes(id))
						: readable;
			return documentStatusesOf({ conferenceId, participantIds });
		}
	})
}));

schemaBuilder.mutationFields((t) => ({
	saveDocumentProgress: t.drizzleField({
		description:
			'Keeps the answers given so far to a document, unchecked but for their shape. Only for the caller themselves, never while impersonating (FORBIDDEN); CONFLICT when `versionId` is no longer the current version.',
		type: DocumentProgressRef,
		args: {
			documentId: t.arg.id({ required: true }),
			versionId: t.arg.id({ required: true }),
			answers: t.arg({ type: 'JSON', required: true })
		},
		validate: progressSchema,
		resolve: async (query, _root, args, ctx) => {
			const participantId = await assertCanSignDocument({
				ctx,
				documentId: String(args.documentId)
			});
			const id = await saveDocumentProgress({
				participantId,
				documentId: String(args.documentId),
				versionId: String(args.versionId),
				answers: rawAnswersSchema.parse(args.answers)
			});
			return db.query.documentProgress
				.findFirst(
					query(
						(await ctx.abilities.documentProgress.filter('read')).merge({ where: { id } }).query
							.single
					)
				)
				.then(assertFindFirstExists);
		}
	}),

	signDocument: t.drizzleField({
		description:
			"Signs the document's current version (`versionId`, CONFLICT when it is no longer current or already signed) with the answers, the full name as in the profile and the drawn strokes (null: typed name only, for anyone who cannot draw). INVALID_INPUT for missing or unfitting answers, another name or details the document prints that are missing. Only for the caller themselves, never while impersonating (FORBIDDEN), once the documents are unlocked and the document asks them. The PDF follows (`pdfFile`); once nothing is left to sign a confirmation mail goes out.",
		type: DocumentSignatureRef,
		args: {
			documentId: t.arg.id({ required: true }),
			versionId: t.arg.id({ required: true }),
			answers: t.arg({ type: 'JSON', required: true }),
			signerName: t.arg.string({ required: true }),
			strokes: t.arg({ type: 'JSON', required: false })
		},
		validate: signSchema,
		resolve: async (query, _root, args, ctx) => {
			const participantId = await assertCanSignDocument({
				ctx,
				documentId: String(args.documentId)
			});
			const id = await signDocument({
				participantId,
				documentId: String(args.documentId),
				versionId: String(args.versionId),
				answers: rawAnswersSchema.parse(args.answers),
				signerName: args.signerName,
				strokes: signatureStrokesSchema.nullish().parse(args.strokes) ?? null,
				...requestFacts(ctx),
				origin: ctx.requestUrl().origin
			});
			return db.query.documentSignature
				.findFirst(query(await readableSignature({ ctx, id })))
				.then(assertFindFirstExists);
		}
	}),

	issueGuardianSheet: t.drizzleField({
		description:
			"Issues the caller's guardian sheet for one or two guardians (their names as they sign), replacing the current one. Its PDF is rendered on download, at `/dashboard/<conferenceId>/documents/guardian-sheet/<sheetId>`. Only for a minor (INVALID_INPUT) who signed every document asking for guardians (CONFLICT), for themselves (FORBIDDEN while impersonating).",
		type: GuardianSheetRef,
		args: {
			conferenceId: t.arg.id({ required: true }),
			guardianNames: t.arg({ type: ['PersonName'], required: true })
		},
		validate: guardianNamesSchema,
		resolve: async (query, _root, args, ctx) => {
			const participantId = await assertCanActOnOwnDocuments({
				ctx,
				conferenceId: String(args.conferenceId)
			});
			const id = await issueGuardianSheet({
				participantId,
				guardianNames: args.guardianNames
			});
			return db.query.guardianSheet
				.findFirst(
					query(
						(await ctx.abilities.guardianSheet.filter('read')).merge({ where: { id } }).query.single
					)
				)
				.then(assertFindFirstExists);
		}
	}),

	setGuardianReading: t.drizzleField({
		description:
			"Settles what a guardian's lines on a sheet say for one of its documents (participant care): whether they signed and wrote place and date. It stands over any scan. `guardianIndex` is 0 or 1.",
		type: GuardianSheetReadingRef,
		args: {
			sheetId: t.arg.id({ required: true }),
			documentId: t.arg.id({ required: true }),
			guardianIndex: t.arg.int({ required: true, validate: z.int().min(0).max(1) }),
			signed: t.arg({ type: guardianReadingValueEnum, required: true }),
			placeDate: t.arg({ type: guardianReadingValueEnum, required: true })
		},
		resolve: async (query, _root, args, ctx) => {
			const readById = await assertCanSetGuardianReading({ ctx, sheetId: String(args.sheetId) });
			const id = await setGuardianReading({
				sheetId: String(args.sheetId),
				documentId: String(args.documentId),
				guardianIndex: args.guardianIndex,
				signed: args.signed,
				placeDate: args.placeDate,
				readById
			});
			return db.query.guardianSheetReading
				.findFirst(
					query(
						(await ctx.abilities.guardianSheetReading.filter('read')).merge({ where: { id } }).query
							.single
					)
				)
				.then(assertFindFirstExists);
		}
	}),

	recordPaperSignature: t.drizzleField({
		description:
			"Records that the person signed the document's current version on paper (participant care), with the answers the paper gives and the day they signed. INVALID_INPUT for missing or unfitting answers, CONFLICT when a valid signature exists.",
		type: DocumentSignatureRef,
		args: {
			participantId: t.arg.id({ required: true }),
			documentId: t.arg.id({ required: true }),
			answers: t.arg({ type: 'JSON', required: true }),
			signedAt: t.arg({ type: 'Date', required: true })
		},
		resolve: async (query, _root, args, ctx) => {
			const participantId = String(args.participantId);
			const recordedById = await assertCanManageDocumentsOf({ ctx, participantId });
			const id = await recordPaperSignature({
				participantId,
				documentId: String(args.documentId),
				answers: rawAnswersSchema.parse(args.answers),
				signedAt: args.signedAt,
				recordedById
			});
			return db.query.documentSignature
				.findFirst(query(await readableSignature({ ctx, id })))
				.then(assertFindFirstExists);
		}
	}),

	invalidateDocumentSignature: t.drizzleField({
		description:
			'Takes a valid signature back (participant care): the person signs again, and a guardian sheet covering it is replaced. CONFLICT when it was taken back already.',
		type: DocumentSignatureRef,
		args: { signatureId: t.arg.id({ required: true }) },
		resolve: async (query, _root, args, ctx) => {
			const signatureId = String(args.signatureId);
			await assertCanManageSignature({ ctx, signatureId });
			await invalidateSignatureByTeam(signatureId);
			return db.query.documentSignature
				.findFirst(query(await readableSignature({ ctx, id: signatureId })))
				.then(assertFindFirstExists);
		}
	}),

	setDocumentReview: t.boolean({
		description:
			"Marks a person's document as a problem (participant care); `review: null` clears the mark. A marked document shows that status above any signature.",
		args: {
			participantId: t.arg.id({ required: true }),
			documentId: t.arg.id({ required: true }),
			review: t.arg({ type: documentReviewEnum, required: false })
		},
		resolve: async (_root, args, ctx) => {
			const participantId = String(args.participantId);
			const reviewedById = await assertCanManageDocumentsOf({ ctx, participantId });
			await setDocumentReview({
				participantId,
				documentId: String(args.documentId),
				review: args.review ?? null,
				reviewedById
			});
			return true;
		}
	})
}));
