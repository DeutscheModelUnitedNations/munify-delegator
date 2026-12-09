import { describe, expect, test } from 'vitest';
import { NO_ANSWER, fillTone, surveyAnswerOptions } from './surveyAnswerOptions';

const option = (countSurveyAnswers: number, upperLimit: number) => ({
	id: 'o',
	title: 'S',
	countSurveyAnswers,
	upperLimit
});

describe('fillTone', () => {
	test('leaves unlimited options plain', () => {
		expect(fillTone(option(500, 0))).toBe('neutral');
	});

	test('warns within five seats of the limit and is red once full', () => {
		expect(fillTone(option(4, 10))).toBe('neutral');
		expect(fillTone(option(5, 10))).toBe('warning');
		expect(fillTone(option(10, 10))).toBe('error');
		expect(fillTone(option(12, 10))).toBe('error');
	});
});

describe('surveyAnswerOptions', () => {
	test('shows a missing answer without offering it, then every option with its fill', () => {
		const [none, limited, open] = surveyAnswerOptions({
			options: [
				{ id: 'a', title: 'A', countSurveyAnswers: 10, upperLimit: 10 },
				{ id: 'b', title: 'B', countSurveyAnswers: 3, upperLimit: 0 }
			],
			noAnswer: 'No answer'
		});
		expect(none).toMatchObject({ value: NO_ANSWER, label: 'No answer', unlisted: true });
		expect(limited).toMatchObject({ value: 'a', detail: { text: '10 / 10', tone: 'error' } });
		expect(open).toMatchObject({ value: 'b', detail: { text: '3', tone: 'neutral' } });
	});
});
