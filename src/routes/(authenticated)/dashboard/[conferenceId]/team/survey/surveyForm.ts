import { z } from 'zod';
import { m } from '#lib/paraglide/messages';
import { datetimeLocalToDate } from '#lib/helpers/conferenceTimezoneDate';

/**
 * What the survey create and edit forms ask for. The deadline is a `datetime-local` value in the
 * conference's timezone, turned into a date by `surveyFields` on save.
 */
export const surveyFormSchema = z.object({
	title: z
		.string()
		.trim()
		.min(1, { error: () => m.surveyTitleRequired() }),
	description: z
		.string()
		.trim()
		.min(1, { error: () => m.surveyDescriptionRequired() }),
	deadline: z.string().min(1, { error: () => m.surveyDeadlineRequired() })
});

export type SurveyFormValues = z.infer<typeof surveyFormSchema>;

/** The fields a survey mutation writes from the form's values. */
export function surveyFields({ values, timezone }: { values: SurveyFormValues; timezone: string }) {
	return {
		title: values.title,
		description: values.description,
		deadline: datetimeLocalToDate({ datetimeLocal: values.deadline, timezone })
	};
}
