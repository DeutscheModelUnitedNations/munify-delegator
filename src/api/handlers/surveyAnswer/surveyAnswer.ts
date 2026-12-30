import { mutationField, implementObject, implementQuery, implementCount } from '#api/rumble';
import {
	distributeUnansweredSurvey,
	upsertSurveyAnswer,
	withdrawSurveyAnswer
} from './surveyAnswerService';
import {
	assertCanAnswerSurvey,
	assertCanDeleteSurveyAnswer,
	assertCanDistributeSurvey,
	registerSurveyAnswerAbilities
} from './surveyAnswerPermissions';
import { mcpTool } from '#api/mcp/mcpTool';

registerSurveyAnswerAbilities();

const SurveyAnswerRef = implementObject({ table: 'surveyAnswer' });
implementQuery({ table: 'surveyAnswer' });
implementCount({ table: 'surveyAnswer' });

// There is no separate create: the first answer to a question and every later change to it are
// the same action from the participant's side.
mutationField('upsertSurveyAnswer', {
	description:
		'Picks the option as the answer to its question, replacing an earlier answer. Participants answer for themselves only (FORBIDDEN otherwise) and are refused a full option and an answer past the deadline (CONFLICT); participant care answers for anybody in its conference, past both. NOT_FOUND for an option the caller cannot read, e.g. of a hidden question.',
	type: SurveyAnswerRef,
	args: {
		optionId: 'ID',
		userId: {
			type: 'ID',
			nullable: true,
			description: 'Whose answer it is; left out, the caller’s own.'
		}
	},
	resolve: async ({ args, context: ctx }) => {
		const { option, participantId, ignoresLimits } = await assertCanAnswerSurvey({
			ctx,
			optionId: args.optionId,
			userId: args.userId
		});
		const answerId = await upsertSurveyAnswer({ option, participantId, ignoresLimits });

		return answerId;
	}
});

mutationField('deleteSurveyAnswer', {
	description:
		'Takes back the answer to the question, leaving it unanswered: participants their own until the deadline, participant care anybody’s. NOT_FOUND when there is none the caller may take back.',
	type: 'Boolean',
	args: {
		questionId: 'ID',
		userId: {
			type: 'ID',
			nullable: true,
			description: 'Whose answer it is; left out, the caller’s own.'
		}
	},
	resolve: async ({ args, context: ctx }) => {
		const answer = await assertCanDeleteSurveyAnswer({
			ctx,
			questionId: args.questionId,
			userId: args.userId
		});
		await withdrawSurveyAnswer({ answerId: answer.id, questionId: answer.questionId });
		return true;
	}
});

mutationField('distributeUnansweredSurvey', {
	description:
		'Answers the question for everybody holding a seat who has not answered it yet, with an option that still has room, so the options fill up evenly. Returns how many answers it gave; whoever found no room is left out. Participant care only (NOT_FOUND otherwise).',
	type: 'Int',
	args: { questionId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanDistributeSurvey({ ctx, questionId: args.questionId });
		return distributeUnansweredSurvey(args.questionId);
	}
});

mcpTool({ mutation: 'distributeUnansweredSurvey', outward: true });
