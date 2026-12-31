import { validated } from '#api/services/argSchemas';
import {
	mutationField,
	implementObject,
	implementQuery,
	implementCount,
	databaseEnum
} from '#api/rumble';
import {
	assertCanCreateAgendaItem,
	assertCanDeleteAgendaItem,
	assertCanSetAgendaItemDiscussionPoints,
	assertCanSetAgendaItemReviewHelpStatus,
	assertCanUpdateAgendaItem,
	registerCommitteeAgendaItemAbilities
} from './committeeAgendaItemPermissions';
import { createAgendaItem, deleteAgendaItem, updateAgendaItem } from './committeeAgendaItemService';
import { mcpTool } from '#api/mcp/mcpTool';
import { discussionPointsSchema } from '#lib/schemata/discussionPoints';

registerCommitteeAgendaItemAbilities();

const CommitteeAgendaItemRef = implementObject({
	table: 'committeeAgendaItem',
	search: { columns: ['title', 'id'] }
});
implementQuery({ table: 'committeeAgendaItem' });
implementCount({ table: 'committeeAgendaItem' });

const reviewHelpStatusEnum = databaseEnum('reviewHelpStatus');
mutationField('createAgendaItem', {
	description:
		'Adds an agenda item (a topic) to a committee: `planSeats` (project management and content lead) in its conference. NOT_FOUND otherwise. `discussionPoints` are its points for discussion, one line each, in order.',
	type: CommitteeAgendaItemRef,
	args: {
		committeeId: 'ID',
		title: 'String',
		teaserText: { type: 'String', nullable: true },
		discussionPoints: { type: ['String'], nullable: true }
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: { discussionPoints: discussionPointsSchema().nullish() }
		});
		await assertCanCreateAgendaItem({ ctx, committeeId: args.committeeId });
		const id = await createAgendaItem(args);

		return id;
	}
});

mcpTool({
	mutation: 'createAgendaItem',
	textArguments: ['title', 'teaserText', 'discussionPoints']
});

mutationField('updateAgendaItem', {
	description:
		'Changes the given fields of an agenda item; left out or `null` keeps a field. `discussionPoints` replaces the whole list of points for discussion (one line each, in order; `[]` clears it).',
	type: CommitteeAgendaItemRef,
	args: {
		id: 'ID',
		title: { type: 'String', nullable: true },
		teaserText: { type: 'String', nullable: true },
		discussionPoints: { type: ['String'], nullable: true }
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: { discussionPoints: discussionPointsSchema().nullish() }
		});
		await assertCanUpdateAgendaItem({ ctx, id: args.id });
		await updateAgendaItem(args);

		return args.id;
	}
});

mcpTool({
	mutation: 'updateAgendaItem',
	textArguments: ['title', 'teaserText', 'discussionPoints']
});

mutationField('setAgendaItemDiscussionPoints', {
	description:
		"Replaces an agenda item's points for discussion (one line each, in order; `[]` clears them): `planSeats` or `editGuide` in its conference, so guide editors set them without otherwise editing the agenda item. Authors and reviewers see them at once; guide pages show them where `{{Diskussionspunkte}}` stands, else below the title.",
	type: CommitteeAgendaItemRef,
	args: { agendaItemId: 'ID', discussionPoints: ['String'] },
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { discussionPoints: discussionPointsSchema() } });
		await assertCanSetAgendaItemDiscussionPoints({ ctx, agendaItemId: args.agendaItemId });
		await updateAgendaItem({ id: args.agendaItemId, discussionPoints: args.discussionPoints });

		return args.agendaItemId;
	}
});

mcpTool({ mutation: 'setAgendaItemDiscussionPoints', textArguments: ['discussionPoints'] });

mutationField('deleteAgendaItem', {
	description: 'Deletes an agenda item; its papers stay, without an agenda item.',
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanDeleteAgendaItem({ ctx, id: args.id });
		await deleteAgendaItem(args.id);
		return true;
	}
});

mcpTool({ mutation: 'deleteAgendaItem' });

mutationField('setAgendaItemReviewHelpStatus', {
	description:
		"Marks whether an agenda item's papers need more reviewers. Paper reviewers may set it without being able to edit the agenda item otherwise.",
	type: CommitteeAgendaItemRef,
	args: { agendaItemId: 'ID', status: reviewHelpStatusEnum },
	resolve: async ({ args, context: ctx }) => {
		await assertCanSetAgendaItemReviewHelpStatus({ ctx, agendaItemId: args.agendaItemId });
		await updateAgendaItem({ id: args.agendaItemId, reviewHelpStatus: args.status });

		return args.agendaItemId;
	}
});
