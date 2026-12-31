import { validated } from '#api/services/argSchemas';
import { webAddressSchema } from '#lib/schemata/webAddress';
import {
	queryField,
	mutationField,
	implementObject,
	implementQuery,
	objectType,
	type ApiContext
} from '#api/rumble';
import { assertAllowed } from '#api/services/authHelper/utils';
import { m } from '#lib/paraglide/messages';
import {
	assertCanReadSchoolMetrics,
	assertCanUpdateSchools,
	canReadSchoolMetrics,
	canUpdateSchool,
	registerSchoolAbilities
} from './schoolPermissions';
import {
	countSchoolParticipations,
	deleteSchool,
	mergeSchools,
	schoolMetrics,
	searchSchoolIds,
	updateSchool
} from './schoolService';
import { schoolRenameSchema, searchSchoolsArgsSchema } from './schoolArgs';
import { requestBatch } from '#api/services/requestBatch';
import { mcpTool } from '#api/mcp/mcpTool';

registerSchoolAbilities();

// by name and place, and by id: a past search in the command palette comes back as its id
/**
 * The conference count of every school a request asks for in one turn (the cards of the sighting):
 * one count query for all of them, the count only for participant care of any conference, else null.
 */
const participationCountOf = requestBatch<ApiContext, number | null>(async ({ ctx, keys }) => {
	if (!(await canReadSchoolMetrics(ctx))) return new Map(keys.map((id) => [id, null]));
	return countSchoolParticipations(keys);
});

const SchoolRef = implementObject({
	table: 'school',
	search: { columns: ['name', 'city', 'id'] },
	fields: (t) => ({
		conferenceParticipationsCount: t.field({
			description:
				"In how many conferences people naming this school as their own actually got a seat. Null unless the caller is participant care of any conference (or a system admin), who read the school's history.",
			type: 'Int',
			nullable: true,
			resolve: async ({ parent: school, context: ctx }) =>
				(await participationCountOf({ ctx, key: school.id })) ?? null
		})
	})
});
implementQuery({ table: 'school' });

const SchoolMetrics = objectType('SchoolConferenceMetrics', {
	description: 'How many people from one school took part in one conference, step by step.',
	fields: {
		conferenceId: 'ID',
		conferenceTitle: 'String',
		startConference: 'DateTime',
		delegations: 'Int',
		participants: { type: 'Int', description: 'Delegation members and single participants' },
		applied: 'Int',
		seated: { type: 'Int', description: 'Participants holding a role' },
		attended: 'Int',
		supervisors: 'Int',
		waitingList: 'Int',
		fromWaitingList: { type: 'Int', description: 'Waiting list entries that were given a seat' }
	}
});

queryField('searchSchools', {
	description:
		'Schools matching what an applicant typed, the likeliest first, for picking one instead of typing it again.',
	type: [SchoolRef],
	args: {
		search: 'String',
		limit: { type: 'Int', nullable: true, description: 'At most 50; 10 when left out.' }
	},
	resolve: async ({ args: sent }) => {
		const args = validated({ args: sent, whole: searchSchoolsArgsSchema });
		const ids = await searchSchoolIds(args);
		if (ids.length === 0) return [];
		// a list of ids is read in its order, the search's ranking
		return ids;
	}
});

queryField('canUpdateSchool', {
	description:
		'Whether the caller may change the school: participant care of a conference where someone names it as their own reads every school, but changes only those.',
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: ({ args: { id }, context: ctx }) => canUpdateSchool({ ctx, id })
});

queryField('schoolMetrics', {
	description:
		'Per conference, how many people from the school registered, applied, got a seat and came, in every conference. NOT_FOUND unless the caller is participant care of any conference.',
	type: [SchoolMetrics],
	args: { schoolId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanReadSchoolMetrics(ctx);
		return schoolMetrics(args.schoolId);
	}
});

mutationField('updateSchool', {
	description:
		'Changes the given fields of a school (participant care of a conference where someone names it as their own); the others stay as they are, `null` clears all but the name.',
	type: SchoolRef,
	args: {
		id: 'ID',
		name: { type: 'String', nullable: true },
		street: { type: 'String', nullable: true },
		apartment: { type: 'String', nullable: true },
		zip: { type: 'String', nullable: true },
		city: { type: 'String', nullable: true },
		region: { type: 'String', nullable: true },
		country: { type: 'String', nullable: true, description: 'ISO 3166-1 alpha-3' },
		isForeignSchool: {
			type: 'Boolean',
			nullable: true,
			description:
				'An Auslandsschule, whose guaranteed seats are limited by `conference.maxGuaranteedSeatsPerForeignSchool`.'
		},
		website: { type: 'String', nullable: true, description: 'An http(s) address.' },
		contactName: { type: 'PersonName', nullable: true },
		contactEmail: { type: 'EmailAddress', nullable: true },
		contactPhone: { type: 'PhoneNumber', nullable: true },
		notes: { type: 'String', nullable: true }
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const { id, contactPhone, isForeignSchool, ...update } = validated({
			args: sent,
			each: { name: schoolRenameSchema, website: webAddressSchema }
		});
		await assertCanUpdateSchools({ ctx, ids: [id] });
		await updateSchool({
			id,
			// stored as E.164, like a person's phone
			update: {
				...update,
				// not nullable: null keeps it
				isForeignSchool: isForeignSchool ?? undefined,
				contactPhone
			}
		});
		return id;
	}
});

mcpTool({
	mutation: 'updateSchool',
	textArguments: ['name', 'street', 'apartment', 'zip', 'city', 'region', 'country', 'website'],
	idempotent: true
});

mutationField('mergeSchools', {
	description:
		'Folds duplicates into one school: everything naming one of `sourceIds` names `targetId` afterwards, across every conference, and the sources are deleted. NOT_FOUND unless the caller may update every one of them.',
	type: SchoolRef,
	args: {
		targetId: 'ID',
		sourceIds: ['ID'],
		name: {
			type: 'String',
			nullable: true,
			description: "A new name for the merged school; left out keeps the target's."
		}
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { name: schoolRenameSchema } });
		await assertCanUpdateSchools({ ctx, ids: [args.targetId, ...args.sourceIds] });
		await mergeSchools({
			targetId: args.targetId,
			sourceIds: args.sourceIds,
			name: args.name ?? undefined
		});

		return args.targetId;
	}
});

mcpTool({ mutation: 'mergeSchools', textArguments: ['name'], outward: true });

mutationField('deleteSchool', {
	description:
		'Deletes a school, for a name typed wrongly: everybody naming it is left without a school. Participant care deletes the schools of its people that nobody outside its conferences names; NOT_FOUND otherwise.',
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args: { id }, context: ctx }) => {
		await assertAllowed({
			ctx,
			table: 'school',
			action: 'delete',
			id,
			options: { message: m.schoolDeleteNotAllowed }
		});
		await deleteSchool(id);
		return true;
	}
});
