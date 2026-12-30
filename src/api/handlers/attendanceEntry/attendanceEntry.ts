import { validated, toDate } from '#api/services/argSchemas';
import {
	queryField,
	mutationField,
	implementObject,
	implementQuery,
	implementCount,
	objectType,
	databaseEnum,
	type ApiContext
} from '#api/rumble';
import { db, schema } from '#api/db/db';
import { whereRows } from '#api/db/whereRows';
import {
	entranceSummary,
	recordScan,
	startSession,
	updateAttendanceSession
} from './attendanceEntryService';
import {
	assertCanCreateAttendanceEntry,
	assertCanReadEntranceSummary,
	assertCanManageAttendanceSession,
	assertCanStartAttendanceSession,
	assertSessionOfConference,
	registerAttendanceEntryAbilities
} from './attendanceEntryPermissions';
import { attendanceEntryPubsub, attendanceSessionPubsub } from '#api/pubsub';
import { z } from 'zod';
import { m } from '#lib/paraglide/messages';
import { deleteIfAllowed } from '#api/services/authHelper/utils';

registerAttendanceEntryAbilities();

/** Changes a session the caller may manage. */
async function manageSession({
	ctx,
	...change
}: { ctx: ApiContext } & Parameters<typeof updateAttendanceSession>[0]) {
	await assertCanManageAttendanceSession({ ctx, sessionId: change.id });
	await updateAttendanceSession(change);
	return true;
}

const attendanceSessionModeEnum = databaseEnum('attendanceSessionMode');
const AttendanceEntryRef = implementObject({ table: 'attendanceEntry' });
const AttendanceSessionRef = implementObject({
	table: 'attendanceSession',
	fields: (t) => ({
		entryCount: t.field({
			description: 'How many people were scanned in the session.',
			type: 'Int',
			resolve: ({ parent: session }) =>
				db.$count(
					schema.attendanceEntry,
					whereRows({ table: schema.attendanceEntry, filter: { sessionId: session.id } })
				)
		})
	})
});

/** An occasion as stored, trimmed; an empty one is refused. */
const occasionSchema = z
	.string()
	.trim()
	.min(1, { error: () => m.attendanceOccasionEmpty() });

/** An access card's number as stored, trimmed, where one is given; an empty one is refused. */
const accessCardSchema = z
	.string()
	.trim()
	.min(1, { error: () => m.scanBadgeRequired() })
	.nullish();

implementQuery({ table: 'attendanceEntry' });
implementCount({ table: 'attendanceEntry' });

const EntranceSummaryRef = objectType('EntranceSummary', {
	description: "The conference's entrance on one day, as counts.",
	fields: {
		expected: { type: 'Int', description: 'People holding a seat in the conference.' },
		checkedIn: {
			type: 'Int',
			description: 'Of them, how many passed the entrance check of a checking session since then.'
		},
		minorsWithoutConsent: {
			type: 'Int',
			description:
				"Of them, how many are under 18 at the conference's start and their guardians' consent is not done."
		}
	}
});

queryField('entranceSummary', {
	description:
		"How many people holding a seat passed the entrance check since `since` (the start of the caller's day) and how many minors lack their guardians' consent. Participant care only.",
	type: EntranceSummaryRef,
	args: { conferenceId: 'ID', since: 'DateTime' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanReadEntranceSummary({ ctx, conferenceId: args.conferenceId });
		return entranceSummary({ conferenceId: args.conferenceId, since: toDate(args.since) });
	}
});
implementQuery({ table: 'attendanceSession' });

mutationField('startAttendanceSession', {
	description:
		'Starts a session; repeating it with the same id changes nothing, so a queue may retry. A name another session of the conference has (ignoring case) is refused with CONFLICT.',
	type: AttendanceSessionRef,
	args: {
		id: 'ID',
		conferenceId: 'ID',
		occasion: 'String',
		mode: attendanceSessionModeEnum,
		surveyOptionIds: {
			type: ['ID'],
			nullable: true,
			description:
				'Survey options of which a scanned person should have picked one; a person who picked none is shown that as an open point. A session that only records checks nothing, so it takes none.'
		}
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: { occasion: occasionSchema },
			whole: z
				.looseObject({ mode: z.string(), surveyOptionIds: z.array(z.string()).nullish() })
				.refine((args) => args.mode !== 'RECORD' || !args.surveyOptionIds?.length, {
					error: () => m.sessionSurveyOptionsNeedCheck()
				})
		});
		const callerId = ctx.mustBeLoggedIn().sub;
		const surveyOptionIds = args.surveyOptionIds ?? [];
		await assertCanStartAttendanceSession({ ctx, conferenceId: args.conferenceId });

		await startSession({
			values: {
				id: args.id,
				conferenceId: args.conferenceId,
				occasion: args.occasion,
				mode: args.mode,
				createdById: callerId
			},
			surveyOptionIds
		});
		// A repeated start must find the session where it was made, not in another conference
		await assertSessionOfConference({ sessionId: args.id, conferenceId: args.conferenceId });

		return args.id;
	}
});

mutationField('setAttendanceSessionOnCertificate', {
	description: 'Lists a session on the participation certificates, or takes it off them.',
	type: 'Boolean',
	args: { id: 'ID', show: 'Boolean' },
	resolve: ({ args, context: ctx }) =>
		manageSession({ ctx, id: args.id, showOnCertificate: args.show })
});

mutationField('renameAttendanceSession', {
	description:
		'Gives a session another name; one another session of the conference has (ignoring case) is refused with CONFLICT.',
	type: 'Boolean',
	args: { id: 'ID', occasion: 'String' },
	resolve: ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { occasion: occasionSchema } });
		return manageSession({ ctx, id: args.id, occasion: args.occasion });
	}
});

mutationField('endAttendanceSession', {
	description: 'Ends a session for everybody working in it; ending it again changes nothing.',
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: ({ args, context: ctx }) => manageSession({ ctx, id: args.id, ended: true })
});

mutationField('reopenAttendanceSession', {
	description:
		'Opens an ended session again, keeping its scans; reopening a running one changes nothing.',
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: ({ args, context: ctx }) => manageSession({ ctx, id: args.id, ended: false })
});

mutationField('createAttendanceEntry', {
	description:
		'Records a scan of the person in a scanner session. A second scan in the same session is refused with ALREADY_SCANNED. Whether the check passed is decided here, as things stand when the scan is written; a session that only records checks nothing. In a session that hands out access cards (`BADGE`) the scan stores the card with it; scanned again, the person gets the new card and keeps the first scan. Once ended, it refuses any scan with CONFLICT.',
	type: AttendanceEntryRef,
	args: {
		userId: 'ID',
		conferenceId: 'ID',
		sessionId: 'ID',
		accessCardId: {
			type: 'String',
			nullable: true,
			description:
				'The card handed to the person: required in a session that hands out cards, refused (INVALID_INPUT) in any other. One another participant carries is refused with CONFLICT.'
		}
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { accessCardId: accessCardSchema } });
		const { callerId } = await assertCanCreateAttendanceEntry({ ctx, args });
		const entryId = await recordScan({
			conferenceId: args.conferenceId,
			sessionId: args.sessionId,
			userId: args.userId,
			recordedById: callerId,
			accessCardId: args.accessCardId ?? undefined
		});

		return entryId;
	}
});

mutationField('deleteAttendanceEntry', {
	description: 'Takes back a recorded scan.',
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		const entry = await db.query.attendanceEntry.findFirst({
			where: { id: args.id },
			columns: { sessionId: true }
		});
		await deleteIfAllowed({ ctx, table: 'attendanceEntry', id: args.id });
		attendanceEntryPubsub.removed();
		// The session's entry count changed, which its readers show
		if (entry) attendanceSessionPubsub.updated(entry.sessionId);

		return true;
	}
});
