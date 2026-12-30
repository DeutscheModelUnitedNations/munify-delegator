import { validated } from '#api/services/argSchemas';
import {
	mutationField,
	implementObject,
	implementQuery,
	implementCount,
	objectType,
	databaseEnum
} from '#api/rumble';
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

registerConferenceParticipantAbilities();
const ConferenceParticipantRef = implementObject({
	table: 'conferenceParticipant',
	fields: (t) => ({
		ofAgeAtConference: t.field({
			description:
				'18 by the start of the conference, so no guardian has to consent; see `isOfAgeAtConference`.',
			type: 'Boolean',
			resolve: ({ parent: participant }) => isOfAgeAtConference(participant.id)
		}),
		checkIssues: t.field({
			description:
				'What the entrance check finds open for the person, without any scanner session: what their check-in page shows.',
			type: [ScanIssueEnum],
			resolve: ({ parent: participant }) =>
				participantCheckIssues({
					conferenceId: participant.conferenceId,
					userId: participant.userId
				})
		})
	})
});

const BulkStatusUpdateResult = objectType('UpdateAllConferenceParticipantsResponse', {
	fields: {
		changed: { type: 'Int', description: 'How many participants the bulk update touched.' }
	}
});
implementQuery({ table: 'conferenceParticipant' });
implementCount({ table: 'conferenceParticipant' });

const administrativeStatusEnum = databaseEnum('administrativeStatus');
const mediaConsentStatusEnum = databaseEnum('mediaConsentStatus');

mutationField('upsertConferenceParticipant', {
	description:
		"Writes the given fields of a person's status in a conference (participant care); fields left out or `null` stay as they are. The row is addressed by id, or by conference plus user id or email: a person without a row gets one if they take part in the conference or are on its team. An unknown email answers NOT_FOUND, an access card another participant carries or a document number another one has CONFLICT.",
	type: ConferenceParticipantRef,
	args: {
		id: { type: 'ID', nullable: true },
		conferenceId: 'ID',
		userId: { type: 'ID', nullable: true },
		userEmail: { type: 'EmailAddress', nullable: true },
		termsAndConditions: { type: administrativeStatusEnum, nullable: true },
		guardianConsent: { type: administrativeStatusEnum, nullable: true },
		mediaConsent: { type: administrativeStatusEnum, nullable: true },
		mediaConsentStatus: { type: mediaConsentStatusEnum, nullable: true },
		paymentStatus: { type: administrativeStatusEnum, nullable: true },
		didAttend: { type: 'Boolean', nullable: true },
		assignedDocumentNumber: { type: 'Int', nullable: true },
		assignNextDocumentNumber: {
			type: 'Boolean',
			nullable: true,
			description:
				'Gives the person the number after the highest one in the conference, instead of `assignedDocumentNumber`. A person who has a number keeps it.'
		},
		accessCardId: { type: 'String', nullable: true }
	},
	resolve: async ({ args: { id, conferenceId, userId, userEmail, ...status }, context: ctx }) => {
		const target = await assertCanUpsertParticipantStatus({
			ctx,
			args: { id, conferenceId, userId, userEmail }
		});
		const statusId = await upsertParticipantStatus({ conferenceId, target, args: status });

		return statusId;
	}
});

mcpTool({
	mutation: 'upsertConferenceParticipant',
	outwardArguments: [
		'paymentStatus',
		'termsAndConditions',
		'guardianConsent',
		'mediaConsent',
		'mediaConsentStatus',
		'didAttend'
	]
});

mutationField('setParticipantSchool', {
	description:
		"Sets a person's school in a conference: the only school a person taking part has, which the seats and numbers per school count, and which the assignment never changes. Without `id` it is the caller's own (as a delegate, single participant or supervisor); with it, participant care correcting somebody's. Both school arguments null removes it, both left out keeps it.",
	type: ConferenceParticipantRef,
	args: {
		conferenceId: 'ID',
		id: {
			type: 'ID',
			nullable: true,
			description: "The participant row; left out for the caller's own."
		},
		schoolId: { type: 'ID', nullable: true, description: 'An existing school.' },
		schoolName: {
			type: 'String',
			nullable: true,
			description: 'The name of a school to find (ignoring case and spacing) or create.'
		}
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { schoolName: schoolNameSchema } });
		const { participantId } = await assertCanSetParticipantSchool({ ctx, args });
		await changeParticipantSchool({
			participantId,
			school: { schoolId: args.schoolId, schoolName: args.schoolName }
		});

		return participantId;
	}
});

mcpTool({ mutation: 'setParticipantSchool', textArguments: ['schoolName'] });

mutationField('updatePostalProgress', {
	description:
		'How far the caller is in the steps of their own postal registration; fields left out or `null` stay as they are. FORBIDDEN for an AI assistant and while impersonating, NOT_FOUND without a part in the conference.',
	type: ConferenceParticipantRef,
	args: {
		conferenceId: 'ID',
		infoRead: { type: 'Boolean', nullable: true, description: 'They read what it is about.' },
		confirmedDetails: {
			type: 'String',
			nullable: true,
			description:
				'The fingerprint of the details they confirmed; others than these are asked about again.'
		},
		confirmedOfAge: {
			type: 'Boolean',
			nullable: true,
			description: 'What they confirmed: that they are, or are not, of age at the conference.'
		}
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const { conferenceId, ...progress } = validated({
			args: sent,
			each: { confirmedDetails: postalFingerprintSchema }
		});
		const { participantId } = await assertCanUpdatePostalProgress({ ctx, conferenceId });
		await updatePostalProgress({ participantId, progress });

		return participantId;
	}
});

mutationField('reportPostalSent', {
	description:
		'Says the postal documents are in the post (`sent: true`, kept as `postalSentAt` with the reporter as `postalSentById`; an earlier report stays) or takes that back (`false`). Only their word: no status changes. Without `participantIds` for the caller themselves; a supervisor may name the people they supervise in the conference (FORBIDDEN otherwise). CONFLICT for documents that arrived (`postalArrivedAt`). FORBIDDEN for an AI assistant and while impersonating. Answers how many rows changed.',
	type: 'Int',
	args: {
		conferenceId: 'ID',
		participantIds: {
			type: ['ID'],
			nullable: true,
			description: "The participant rows whose documents went, the caller's own or their students'."
		},
		sent: 'Boolean'
	},
	resolve: async ({ args, context: ctx }) => {
		const { participantIds, reporterId } = await assertCanReportPostalSent({
			ctx,
			conferenceId: args.conferenceId,
			participantIds: args.participantIds
		});
		return reportPostalSent({ participantIds, sent: args.sent, reporterId });
	}
});

mutationField('updatePaymentProgress', {
	description:
		'How far the caller is on their own payment page; fields left out or `null` stay as they are. FORBIDDEN for an AI assistant and while impersonating, NOT_FOUND without a part in the conference.',
	type: ConferenceParticipantRef,
	args: {
		conferenceId: 'ID',
		infoRead: {
			type: 'Boolean',
			nullable: true,
			description: 'They read what the payment is about.'
		}
	},
	resolve: async ({ args: { conferenceId, ...progress }, context: ctx }) => {
		const { participantId } = await assertCanUpdatePostalProgress({ ctx, conferenceId });
		await updatePaymentProgress({ participantId, progress });

		return participantId;
	}
});

mutationField('updateAllConferenceParticipants', {
	description:
		'Sets whether everybody registered in the conference attended (participant care), creating the participant rows that are missing.',
	type: BulkStatusUpdateResult,
	args: { conferenceId: 'ID', didAttend: { type: 'Boolean', nullable: true } },
	resolve: async ({ args, context: ctx }) => {
		await assertCanSetAttendanceForAll({ ctx, conferenceId: args.conferenceId });
		const changed = await setAttendanceForAll(args);

		return { changed };
	}
});

mcpTool({ mutation: 'updateAllConferenceParticipants', outward: true });
