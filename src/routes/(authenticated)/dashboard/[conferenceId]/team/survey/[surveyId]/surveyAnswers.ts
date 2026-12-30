import { fetchAllLive } from '#lib/api/allRows';
import { liveCount } from '#lib/api/liveCount';
import { client } from '#lib/api/rumbleClient/client';

const answeringUser = { id: true, givenName: true, familyName: true } as const;

/**
 * One survey's options and answers, plus everyone who still owes an answer. The answers and people
 * are read whole, however many there are; how many still owe one is counted by the API.
 */
export async function fetchSurveyResults({
	conferenceId,
	surveyId
}: {
	conferenceId: string;
	surveyId: string;
}) {
	const answered = { questionId: { eq: surveyId } };
	/** Anyone who holds a seat but has not answered this question yet. */
	const notAnswered = {
		conference: { id: { eq: conferenceId } },
		user: { NOT: { surveyAnswers: answered } }
	};
	const members = { ...notAnswered, delegation: { assignedRoleId: { isNotNull: true } } } as const;
	const singles = { ...notAnswered, assignedRoleId: { isNotNull: true } } as const;

	const [survey, answers, delegationMembers, singleParticipants, membersOpen, singlesOpen] =
		await Promise.all([
			client.liveQuery.surveyQuestion({
				__args: { id: surveyId },
				options: {
					id: true,
					title: true,
					description: true,
					countSurveyAnswers: true,
					upperLimit: true
				}
			}),
			fetchAllLive({
				count: () => client.query.surveyAnswersCount({ __args: { where: answered } }),
				page: (page) =>
					client.liveQuery.surveyAnswers({
						__args: { where: answered, orderBy: { id: 'asc' }, ...page },
						createdAt: true,
						option: { id: true },
						user: answeringUser
					})
			}),
			fetchAllLive({
				count: () => client.query.delegationMembersCount({ __args: { where: members } }),
				page: (page) =>
					client.liveQuery.delegationMembers({
						__args: { where: members, orderBy: { id: 'asc' }, ...page },
						user: answeringUser
					})
			}),
			fetchAllLive({
				count: () => client.query.singleParticipantsCount({ __args: { where: singles } }),
				page: (page) =>
					client.liveQuery.singleParticipants({
						__args: { where: singles, orderBy: { id: 'asc' }, ...page },
						user: answeringUser
					})
			}),
			liveCount(client.liveQuery.delegationMembersCount({ __args: { where: members } })),
			liveCount(client.liveQuery.singleParticipantsCount({ __args: { where: singles } }))
		]);

	// Getters over the live results, so whoever reads them follows the changes.
	return {
		survey,
		get answers() {
			return answers();
		},
		// one part per person and conference: nobody is in both lists
		get usersNotAnswered() {
			return [...delegationMembers(), ...singleParticipants()].map((row) => row.user);
		},
		get notAnsweredCount() {
			return membersOpen.current + singlesOpen.current;
		}
	};
}
