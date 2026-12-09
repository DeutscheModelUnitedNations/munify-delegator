import { db } from '#api/db/db';
import { enum_, object, query, schemaBuilder, type ApiContext } from '#api/rumble';
import { assertFindFirstExists } from '@m1212e/rumble';
import {
	changeParticipantSchool,
	isOfAgeAtConference,
	postalFingerprintSchema,
	reportPostalSent,
	setAttendanceForAll,
	updatePaymentProgress,
	updatePostalProgress,
	upsertParticipantStatus
} from './conferenceParticipantService';
import { ScanIssueEnum } from '#api/handlers/scanLookup/scanLookup';
import { participantCheckIssues } from '#api/handlers/scanLookup/scanLookupService';
import { schoolNameSchema } from '#lib/schemata/schoolChoice';
import {
	assertCanSetAttendanceForAll,
	assertCanReportPostalSent,
	assertCanSetParticipantSchool,
	assertCanUpdatePostalProgress,
	assertCanUpsertParticipantStatus,
	registerConferenceParticipantAbilities
} from './conferenceParticipantPermissions';
import { mcpTool } from '#api/mcp/mcpTool';
import { assertCanActOnOwnDocuments } from '#api/handlers/documentSignature/documentSignaturePermissions';
import { resetOwnDocuments } from '#api/handlers/documentSignature/guardianSheetService';
import { refreshCallerAbilities } from '#api/services/authHelper/callerFacts';

registerConferenceParticipantAbilities();

/**
 * The participant row `id` as far as the caller may read it once the mutation has written it
 * (`refreshCallerAbilities`), for a `drizzleField` to answer with.
 */
async function readableParticipant({ ctx, id }: { ctx: ApiContext; id: string }) {
	await refreshCallerAbilities(ctx);
	return (await ctx.abilities.conferenceParticipant.filter('read')).merge({ where: { id } }).query
		.single;
}

const ConferenceParticipantRef = object({
	table: 'conferenceParticipant',
	adjust: (t) => ({
		ofAgeAtConference: t.field({
			description:
				"At least the conference's age of majority (`Conference.ageOfMajority`) by its start, so no guardian has to consent; `false` without a birthday. See `isOfAgeAtConference`.",
			type: 'Boolean',
			resolve: (participant) => isOfAgeAtConference(participant.id)
		}),
		checkIssues: t.field({
			description:
				'What the entrance check finds open for the person, without any scanner session: what their check-in page shows.',
			type: [ScanIssueEnum],
			resolve: (participant) =>
				participantCheckIssues({
					conferenceId: participant.conferenceId,
					userId: participant.userId
				})
		})
	})
});

const BulkStatusUpdateResult = schemaBuilder.simpleObject(
	'UpdateAllConferenceParticipantsResponse',
	{
		fields: (t) => ({
			changed: t.int({ description: 'How many participants the bulk update touched.' })
		})
	}
);
query({ table: 'conferenceParticipant' });

const administrativeStatusEnum = enum_({ tsName: 'administrativeStatus' });

schemaBuilder.mutationFields((t) => ({
	upsertConferenceParticipant: t.drizzleField({
		// A status a mail follows from (payment received, documents complete, the certificate).
		extensions: mcpTool({
			outwardArguments: ['paymentStatus', 'didAttend']
		}),
		description:
			"Writes the given fields of a person's status in a conference (participant care); fields left out or `null` stay as they are. The row is addressed by id, or by conference plus user id or email: a person without a row gets one if they take part in the conference or are on its team. An unknown email answers NOT_FOUND, an access card another participant carries or a document number another one has CONFLICT.",
		type: ConferenceParticipantRef,
		args: {
			id: t.arg.id(),
			conferenceId: t.arg.id({ required: true }),
			userId: t.arg.id(),
			userEmail: t.arg({ type: 'EmailAddress' }),
			paymentStatus: t.arg({ type: administrativeStatusEnum }),
			didAttend: t.arg.boolean(),
			assignedDocumentNumber: t.arg.int(),
			assignNextDocumentNumber: t.arg.boolean({
				description:
					'Gives the person the number after the highest one in the conference, instead of `assignedDocumentNumber`. A person who has a number keeps it.'
			}),
			accessCardId: t.arg.string()
		},
		resolve: async (query, _root, { id, conferenceId, userId, userEmail, ...status }, ctx) => {
			const target = await assertCanUpsertParticipantStatus({
				ctx,
				args: { id, conferenceId, userId, userEmail }
			});
			const statusId = await upsertParticipantStatus({ conferenceId, target, args: status });

			return db.query.conferenceParticipant
				.findFirst(query(await readableParticipant({ ctx, id: statusId })))
				.then(assertFindFirstExists);
		}
	}),

	setParticipantSchool: t.drizzleField({
		extensions: mcpTool({ textArguments: ['schoolName'] }),
		description:
			"Sets a person's school in a conference: the only school a person taking part has, which the seats and numbers per school count, and which the assignment never changes. Without `id` it is the caller's own (as a delegate, single participant or supervisor); with it, participant care correcting somebody's. Both school arguments null removes it, both left out keeps it.",
		type: ConferenceParticipantRef,
		args: {
			conferenceId: t.arg.id({ required: true }),
			id: t.arg.id({ description: "The participant row; left out for the caller's own." }),
			schoolId: t.arg.id({ description: 'An existing school.' }),
			schoolName: t.arg
				.string({
					description: 'The name of a school to find (ignoring case and spacing) or create.'
				})
				.validate(schoolNameSchema)
		},
		resolve: async (query, _root, args, ctx) => {
			const { participantId } = await assertCanSetParticipantSchool({ ctx, args });
			await changeParticipantSchool({
				participantId,
				school: { schoolId: args.schoolId, schoolName: args.schoolName }
			});

			return db.query.conferenceParticipant
				.findFirst(query(await readableParticipant({ ctx, id: participantId })))
				.then(assertFindFirstExists);
		}
	}),

	updatePostalProgress: t.drizzleField({
		description:
			'How far the caller is in the steps of their own postal registration; fields left out or `null` stay as they are. FORBIDDEN for an AI assistant and while impersonating, NOT_FOUND without a part in the conference.',
		type: ConferenceParticipantRef,
		args: {
			conferenceId: t.arg.id({ required: true }),
			infoRead: t.arg.boolean({ description: 'They read what it is about.' }),
			confirmedDetails: t.arg
				.string({
					description:
						'The fingerprint of the details they confirmed; others than these are asked about again.'
				})
				.validate(postalFingerprintSchema),
			confirmedOfAge: t.arg.boolean({
				description: 'What they confirmed: that they are, or are not, of age at the conference.'
			})
		},
		resolve: async (query, _root, { conferenceId, ...progress }, ctx) => {
			const { participantId } = await assertCanUpdatePostalProgress({ ctx, conferenceId });
			await updatePostalProgress({ participantId, progress });

			return db.query.conferenceParticipant
				.findFirst(query(await readableParticipant({ ctx, id: participantId })))
				.then(assertFindFirstExists);
		}
	}),

	resetMyDocuments: t.drizzleField({
		description:
			"Starts the caller's application documents over: their signatures are taken back (kept as a record, reason RESET), saved answers deleted, the guardian sheet replaced and the steps before the documents asked again. CONFLICT once they downloaded a guardian sheet of theirs; FORBIDDEN for an AI assistant and while impersonating, NOT_FOUND without a part in the conference.",
		type: ConferenceParticipantRef,
		args: { conferenceId: t.arg.id({ required: true }) },
		resolve: async (query, _root, args, ctx) => {
			const conferenceId = String(args.conferenceId);
			const participantId = await assertCanActOnOwnDocuments({ ctx, conferenceId });
			await resetOwnDocuments({ participantId, userId: ctx.mustBeLoggedIn().sub });
			return db.query.conferenceParticipant
				.findFirst(query(await readableParticipant({ ctx, id: participantId })))
				.then(assertFindFirstExists);
		}
	}),

	reportPostalSent: t.field({
		description:
			'Says the postal documents are in the post (`sent: true`, kept as `postalSentAt` with the reporter as `postalSentById`; an earlier report stays) or takes that back (`false`). Only their word: no status changes. Without `participantIds` for the caller themselves; a supervisor may name the people they supervise in the conference (FORBIDDEN otherwise). CONFLICT for documents that arrived (`postalArrivedAt`). FORBIDDEN for an AI assistant and while impersonating. Answers how many rows changed.',
		type: 'Int',
		args: {
			conferenceId: t.arg.id({ required: true }),
			participantIds: t.arg.idList({
				description:
					"The participant rows whose documents went, the caller's own or their students'."
			}),
			sent: t.arg.boolean({ required: true })
		},
		resolve: async (_root, args, ctx) => {
			const { participantIds, reporterId } = await assertCanReportPostalSent({
				ctx,
				conferenceId: args.conferenceId,
				participantIds: args.participantIds
			});
			return reportPostalSent({ participantIds, sent: args.sent, reporterId });
		}
	}),

	updatePaymentProgress: t.drizzleField({
		description:
			'How far the caller is on their own payment page; fields left out or `null` stay as they are. FORBIDDEN for an AI assistant and while impersonating, NOT_FOUND without a part in the conference.',
		type: ConferenceParticipantRef,
		args: {
			conferenceId: t.arg.id({ required: true }),
			infoRead: t.arg.boolean({ description: 'They read what the payment is about.' })
		},
		resolve: async (query, _root, { conferenceId, ...progress }, ctx) => {
			const { participantId } = await assertCanUpdatePostalProgress({ ctx, conferenceId });
			await updatePaymentProgress({ participantId, progress });

			return db.query.conferenceParticipant
				.findFirst(query(await readableParticipant({ ctx, id: participantId })))
				.then(assertFindFirstExists);
		}
	}),

	updateAllConferenceParticipants: t.field({
		// Attendance is what the certificate mails follow from.
		extensions: mcpTool({ outward: true }),
		description:
			'Sets whether everybody registered in the conference attended (participant care), creating the participant rows that are missing.',
		type: BulkStatusUpdateResult,
		args: {
			conferenceId: t.arg.id({ required: true }),
			didAttend: t.arg.boolean()
		},
		resolve: async (_root, args, ctx) => {
			await assertCanSetAttendanceForAll({ ctx, conferenceId: args.conferenceId });
			const changed = await setAttendanceForAll(args);

			return { changed };
		}
	})
}));
