import {
	mutationField,
	implementObject,
	implementQuery,
	implementCount,
	objectType,
	databaseEnum
} from '#api/rumble';
import {
	attendancesOf,
	decidePossibleDuplicate,
	scanConferenceForDuplicates
} from './possibleDuplicateService';
import {
	assertCanDecidePossibleDuplicate,
	assertCanScanPossibleDuplicates,
	registerPossibleDuplicateAbilities
} from './possibleDuplicatePermissions';
import { mcpTool } from '#api/mcp/mcpTool';

registerPossibleDuplicateAbilities();

const statusEnum = databaseEnum('possibleDuplicateStatus');

const AttendanceRef = objectType('PossibleDuplicateAttendance', {
	description: 'A conference an account of a possible duplicate took part in, and as what.',
	fields: {
		conferenceId: { type: 'ID', description: "The conference's id." },
		title: { type: 'String', description: "The conference's title." },
		startConference: {
			type: 'DateTime',
			description: 'When the conference started.'
		},
		role: {
			type: 'String',
			description: 'How the account took part: DELEGATION_MEMBER, SINGLE_PARTICIPANT or SUPERVISOR.'
		}
	}
});

const PossibleDuplicateRef = implementObject({
	table: 'possibleDuplicate',
	fields: (t) => ({
		userAttendances: t.field({
			description:
				"The conferences the pair's first account took part in, latest first, of every organizer.",
			type: [AttendanceRef],
			resolve: ({ parent: pair }) => attendancesOf(pair.userId)
		}),
		candidateAttendances: t.field({
			description:
				"The conferences the pair's second account took part in, latest first, of every organizer.",
			type: [AttendanceRef],
			resolve: ({ parent: pair }) => attendancesOf(pair.candidateId)
		})
	})
});
implementQuery({ table: 'possibleDuplicate' });
implementCount({ table: 'possibleDuplicate' });

mutationField('scanPossibleDuplicates', {
	description:
		'Compares everyone taking part in the conference with the accounts of earlier conferences and those with a care note, and stores the pairs found: new ones open, known ones with a fresh score but their decision kept. Answers how many pairs the scan found.',
	type: 'Int',
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanScanPossibleDuplicates({ ctx, conferenceId: args.conferenceId });
		return scanConferenceForDuplicates(args.conferenceId);
	}
});

mutationField('decidePossibleDuplicate', {
	description:
		"Settles a pair: `CONFIRMED` (one person), `DISMISSED` (two people), or back to `OPEN`, which forgets who decided. A dismissed pair no longer lets the care team read the other account's notes. NOT_FOUND for a pair the caller may not decide.",
	type: PossibleDuplicateRef,
	args: { id: 'ID', status: statusEnum },
	resolve: async ({ args, context: ctx }) => {
		const { callerId } = await assertCanDecidePossibleDuplicate({ ctx, id: args.id });
		await decidePossibleDuplicate({ id: args.id, status: args.status, decidedById: callerId });

		return args.id;
	}
});

mcpTool({ mutation: 'decidePossibleDuplicate' });
