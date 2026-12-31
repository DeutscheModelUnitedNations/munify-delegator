import { queryField, objectType } from '#api/rumble';
import { assertCanReadCollectiveGroups } from './collectiveGroupPermissions';
import { loadCollectiveGroups, loadSchoolApplicants } from './collectiveGroupService';

const CollectiveGroupSchool = objectType('CollectiveGroupSchool', {
	description: 'The school of a group decided together.',
	fields: {
		id: 'ID',
		name: 'String',
		isForeignSchool: { type: 'Boolean', description: 'An Auslandsschule.' }
	}
});

const CollectiveGroupMember = objectType('CollectiveGroupMember', {
	description: 'A delegation member of a group decided together.',
	fields: {
		delegationMemberId: 'ID',
		delegationId: {
			type: 'ID',
			description: 'The delegation whose review decides about the member.'
		}
	}
});

const CollectiveGroup = objectType('CollectiveGroup', {
	description:
		'The applied students of one supervisor from one school, with every member from that school of a delegation the supervisor is linked to through any member, as long as there are at most `conference.maxCollectiveGroupSize` of them: they all get a seat or none.',
	fields: {
		key: { type: 'String', description: 'The supervisor and the school, as one key.' },
		supervisorId: { type: 'ID', description: 'The conference supervisor.' },
		school: CollectiveGroupSchool,
		members: [CollectiveGroupMember],
		singleParticipantIds: ['ID'],
		size: { type: 'Int', description: 'Delegation members and single participants together.' }
	}
});

const SchoolApplicants = objectType('SchoolApplicants', {
	description: 'The people of one school who applied, delegation members and single participants.',
	fields: {
		school: CollectiveGroupSchool,
		members: [CollectiveGroupMember],
		singleParticipantIds: ['ID'],
		size: { type: 'Int', description: 'Delegation members and single participants together.' }
	}
});

queryField('schoolApplicants', {
	description:
		"The conference's applicants by their own school, by school name; only schools with more than one. Not live. Participant care only (FORBIDDEN otherwise).",
	type: [SchoolApplicants],
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanReadCollectiveGroups({ ctx, conferenceId: args.conferenceId });
		return loadSchoolApplicants(args.conferenceId);
	}
});

queryField('collectiveGroups', {
	description:
		"The conference's groups decided together, by school name; none while the rule is switched off. A student with two supervisors is in two groups. Not live: ask again to see new supervisions. Participant care only (FORBIDDEN otherwise).",
	type: [CollectiveGroup],
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanReadCollectiveGroups({ ctx, conferenceId: args.conferenceId });
		return loadCollectiveGroups(args.conferenceId);
	}
});
