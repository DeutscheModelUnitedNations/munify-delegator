import { LIST_LIMITS } from '#lib/api/listLimits';
import { client } from '#lib/api/rumbleClient/client';
import { calendarDayFields, calendarDaysOf } from '#lib/api/calendarDays';

/**
 * The conference's schedule with what decides which of it a person follows: the survey options
 * each entry is limited to, and the ones the person picked (`personalCalendarDays`).
 */
export function fetchPersonalSchedule({
	conferenceId,
	userId
}: {
	conferenceId: string;
	userId: string;
}) {
	return Promise.all([
		client.subscribe.conference({
			__args: { id: conferenceId },
			timezone: true,
			showCalendar: true
		}),
		client.subscribe.calendarDays({
			__args: calendarDaysOf(conferenceId),
			...calendarDayFields,
			entries: {
				...calendarDayFields.entries,
				surveyOptions: { __args: { limit: LIST_LIMITS.entrySurveyOptions }, id: true }
			}
		}),
		client.subscribe.surveyAnswers({
			__args: {
				where: {
					user: { id: { eq: userId } },
					question: { conferenceId: { eq: conferenceId } }
				}
			},
			option: { id: true }
		})
	]);
}
