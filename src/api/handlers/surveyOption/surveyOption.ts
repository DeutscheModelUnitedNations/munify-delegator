import { validated } from '#api/services/argSchemas';
import { mutationField, implementObject, implementQuery } from '#api/rumble';
import {
	assertCanCreateSurveyOption,
	registerSurveyOptionAbilities
} from './surveyOptionPermissions';
import { countAnswers, createSurveyOption, upperLimitSchema } from './surveyOptionService';
import { refusingSurveyConflicts } from '#api/handlers/surveyQuestion/surveyQuestionService';
import { surveyOptionPubsub } from '#api/pubsub';
import { deleteIfAllowed, updateIfAllowed } from '#api/services/authHelper/utils';
import { m } from '#lib/paraglide/messages';
import { mcpTool } from '#api/mcp/mcpTool';

registerSurveyOptionAbilities();

const SurveyOptionRef = implementObject({
	table: 'surveyOption',
	fields: (t) => ({
		countSurveyAnswers: t.field({
			description:
				'How many participants picked this option - the survey result, in effect. Readable wherever the option is, so participants see how full it is.',
			type: 'Int',
			resolve: ({ parent: option }) => countAnswers(option.id)
		})
	})
});
implementQuery({ table: 'surveyOption' });

mutationField('createSurveyOption', {
	description:
		'Adds an option to a survey question, with how many may pick it. A title the question already has is refused with CONFLICT.',
	type: SurveyOptionRef,
	args: {
		questionId: 'ID',
		title: 'String',
		description: 'String',
		upperLimit: { type: 'Int', description: 'How many may pick it; 0 for no limit.' }
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { upperLimit: upperLimitSchema } });
		await assertCanCreateSurveyOption({ ctx, questionId: args.questionId });
		const id = await createSurveyOption({
			questionId: args.questionId,
			title: args.title,
			description: args.description,
			upperLimit: args.upperLimit
		});

		return id;
	}
});

mcpTool({ mutation: 'createSurveyOption', textArguments: ['title', 'description'] });

mutationField('updateSurveyOption', {
	description:
		'Changes the given fields of a survey option; the others stay as they are, and `null` leaves one alone too. A lower limit keeps the answers already given. A title the question already has is refused with CONFLICT.',
	type: SurveyOptionRef,
	args: {
		id: 'ID',
		title: { type: 'String', nullable: true },
		description: { type: 'String', nullable: true },
		upperLimit: {
			type: 'Int',
			nullable: true,
			description: 'How many may pick it; 0 for no limit.'
		}
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { upperLimit: upperLimitSchema.nullish() } });
		await refusingSurveyConflicts({
			write: updateIfAllowed({
				ctx,
				table: 'surveyOption',
				id: args.id,
				// None is ever null in the table: null leaves it as it is, like undefined.
				values: {
					title: args.title ?? undefined,
					description: args.description ?? undefined,
					upperLimit: args.upperLimit ?? undefined,
					updatedAt: new Date()
				}
			}),
			titleTaken: m.surveyOptionTitleTaken
		});
		surveyOptionPubsub.updated(args.id);

		return args.id;
	}
});

mcpTool({ mutation: 'updateSurveyOption', textArguments: ['title', 'description'] });

mutationField('deleteSurveyOption', {
	description:
		'Deletes a survey option. Refused with CONFLICT while somebody has picked it or a schedule entry is limited to it; scanner sessions expecting it simply stop expecting it.',
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await refusingSurveyConflicts({
			write: deleteIfAllowed({ ctx, table: 'surveyOption', id: args.id }),
			referenced: m.surveyOptionInUse
		});
		surveyOptionPubsub.removed();

		return true;
	}
});

mcpTool({ mutation: 'deleteSurveyOption' });
