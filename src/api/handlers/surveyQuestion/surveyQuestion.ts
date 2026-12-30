import { toDate } from '#api/services/argSchemas';
import { mutationField, implementObject, implementQuery } from '#api/rumble';
import {
	assertCanCreateSurveyQuestion,
	canReadSurveyProgress,
	registerSurveyQuestionAbilities
} from './surveyQuestionPermissions';
import { countUnanswered } from '#api/handlers/surveyAnswer/surveyAnswerService';
import { createSurveyQuestion, refusingSurveyConflicts } from './surveyQuestionService';
import { nullToUndefined } from '#api/services/args';
import { surveyQuestionPubsub } from '#api/pubsub';
import { deleteIfAllowed, updateIfAllowed } from '#api/services/authHelper/utils';
import { m } from '#lib/paraglide/messages';
import { mcpTool } from '#api/mcp/mcpTool';

registerSurveyQuestionAbilities();

const SurveyQuestionRef = implementObject({
	table: 'surveyQuestion',
	fields: (t) => ({
		unansweredCount: t.field({
			type: 'Int',
			nullable: true,
			description:
				'How many people holding a seat in the conference have not answered yet. Null for whoever does not manage its participants.',
			resolve: async ({ parent: question, context: ctx }) =>
				(await canReadSurveyProgress({ ctx, conferenceId: question.conferenceId }))
					? countUnanswered({ conferenceId: question.conferenceId, questionId: question.id })
					: null
		})
	})
});
implementQuery({ table: 'surveyQuestion' });

mutationField('createSurveyQuestion', {
	description:
		'Adds a survey question to the conference, by default as a draft participants do not see yet. A title the conference already has is refused with CONFLICT.',
	type: SurveyQuestionRef,
	args: {
		conferenceId: 'ID',
		title: 'String',
		description: 'String',
		deadline: {
			type: 'DateTime',
			description: 'Until when participants answer and change their answer.'
		},
		draft: {
			type: 'Boolean',
			nullable: true,
			description: 'Hidden from participants until published; default.'
		},
		hidden: {
			type: 'Boolean',
			nullable: true,
			description: 'Kept from participants even once published.'
		},
		showSelectionOnDashboard: {
			type: 'Boolean',
			nullable: true,
			description: "Shows a participant's choice on their dashboard."
		}
	},
	resolve: async ({ args, context: ctx }) => {
		await assertCanCreateSurveyQuestion({ ctx, conferenceId: args.conferenceId });
		const id = await createSurveyQuestion({
			conferenceId: args.conferenceId,
			title: args.title,
			description: args.description,
			deadline: toDate(args.deadline),
			draft: nullToUndefined(args.draft),
			hidden: nullToUndefined(args.hidden),
			showSelectionOnDashboard: nullToUndefined(args.showSelectionOnDashboard)
		});

		return id;
	}
});

mcpTool({ mutation: 'createSurveyQuestion', textArguments: ['title', 'description'] });

mutationField('updateSurveyQuestion', {
	description:
		'Changes the given fields of a survey question; the others stay as they are, and `null` leaves one alone too. A title the conference already has is refused with CONFLICT.',
	type: SurveyQuestionRef,
	args: {
		id: 'ID',
		title: { type: 'String', nullable: true },
		description: { type: 'String', nullable: true },
		deadline: { type: 'DateTime', nullable: true },
		draft: { type: 'Boolean', nullable: true },
		hidden: { type: 'Boolean', nullable: true },
		showSelectionOnDashboard: { type: 'Boolean', nullable: true }
	},
	resolve: async ({ args, context: ctx }) => {
		await refusingSurveyConflicts({
			write: updateIfAllowed({
				ctx,
				table: 'surveyQuestion',
				id: args.id,
				values: {
					title: nullToUndefined(args.title),
					description: nullToUndefined(args.description),
					deadline: toDate(nullToUndefined(args.deadline)),
					draft: nullToUndefined(args.draft),
					hidden: nullToUndefined(args.hidden),
					showSelectionOnDashboard: nullToUndefined(args.showSelectionOnDashboard),
					updatedAt: new Date()
				}
			}),
			titleTaken: m.surveyQuestionTitleTaken
		});
		surveyQuestionPubsub.updated(args.id);

		return args.id;
	}
});

mcpTool({ mutation: 'updateSurveyQuestion', textArguments: ['title', 'description'] });

mutationField('deleteSurveyQuestion', {
	description:
		'Deletes a survey question. Refused with CONFLICT while it still has options: delete those first.',
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await refusingSurveyConflicts({
			write: deleteIfAllowed({ ctx, table: 'surveyQuestion', id: args.id }),
			referenced: m.surveyQuestionHasOptions
		});
		surveyQuestionPubsub.removed();

		return true;
	}
});

mcpTool({ mutation: 'deleteSurveyQuestion' });
