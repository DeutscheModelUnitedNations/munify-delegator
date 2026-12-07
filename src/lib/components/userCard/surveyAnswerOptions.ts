import type { StatusOption, StatusTone } from './ui/StateMenu.svelte';

/** The state of a question nobody answered for the person: shown, never chosen. */
export const NO_ANSWER = '';

interface SurveyOption {
	id: string;
	title: string;
	countSurveyAnswers: number;
	upperLimit: number;
}

/** Red once an option is full, amber within five seats of it; unlimited options stay plain. */
export function fillTone({ countSurveyAnswers, upperLimit }: SurveyOption): StatusTone {
	if (upperLimit === 0) return 'neutral';
	if (countSurveyAnswers >= upperLimit) return 'error';
	return countSurveyAnswers >= upperLimit - 5 ? 'warning' : 'neutral';
}

/** A question's options as states of the user card, each with how full it is. */
export function surveyAnswerOptions({
	options,
	noAnswer
}: {
	options: SurveyOption[];
	noAnswer: string;
}): StatusOption<string>[] {
	return [
		{ value: NO_ANSWER, label: noAnswer, tone: 'warning', unlisted: true },
		...options.map((option) => ({
			value: option.id,
			label: option.title,
			tone: 'success' as const,
			detail: {
				text:
					option.upperLimit > 0
						? `${option.countSurveyAnswers} / ${option.upperLimit}`
						: `${option.countSurveyAnswers}`,
				tone: fillTone(option)
			}
		}))
	];
}
