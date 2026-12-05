import { describe, expect, it } from 'vitest';
import { answerIssues, answerLines, answersSchemaFor, visibleDocument } from './answers';
import type { AnswerValue } from './conditions';
import type { DocumentContent } from './schema';
import { ID, mediaDocument } from './testContent';

const adult = { minor: false, participation: 'SINGLE' } as const;
const minor = { minor: true, participation: 'SINGLE' } as const;
const content = mediaDocument();

describe('visibleDocument', () => {
	it('hides fields until the field they read is answered', () => {
		const ids = (answers: Record<string, AnswerValue>) =>
			visibleDocument({ content, facts: adult, answers }).fields.map((f) => f.fieldId);
		expect(ids({})).toEqual([ID.photo]);
		expect(ids({ [ID.photo]: true })).toEqual([ID.photo, ID.press, ID.channel]);
	});

	it('drops answers of fields that are hidden', () => {
		const { answers } = visibleDocument({
			content,
			facts: adult,
			answers: { [ID.photo]: false, [ID.press]: true, [ID.reason]: 'x', unknown: 1 }
		});
		expect(answers).toEqual({ [ID.photo]: false });
	});
});

describe('answerIssues', () => {
	it('asks for required fields that show', () => {
		expect(answerIssues({ content, facts: adult, answers: {} })).toEqual([]);
		expect(answerIssues({ content, facts: minor, answers: { [ID.photo]: true } })).toEqual([
			{ fieldId: ID.press, code: 'required' },
			{ fieldId: ID.reason, code: 'required' }
		]);
	});

	it('refuses values that do not fit', () => {
		const issues = answerIssues({
			content,
			facts: minor,
			answers: {
				[ID.photo]: true,
				[ID.press]: true,
				[ID.channel]: [ID.optWeb, ID.optWeb],
				[ID.reason]: 'much longer than twenty characters'
			}
		});
		expect(issues).toEqual([
			{ fieldId: ID.channel, code: 'invalid' },
			{ fieldId: ID.reason, code: 'invalid' }
		]);
	});
});

describe('answersSchemaFor', () => {
	it('gives back only what shows', () => {
		const schema = answersSchemaFor({ content, facts: adult });
		expect(schema.parse({ [ID.photo]: true, [ID.press]: true, [ID.reason]: 'x' })).toEqual({
			[ID.photo]: true,
			[ID.press]: true
		});
		const failed = schema.safeParse({ [ID.photo]: true });
		expect(failed.success).toBe(false);
		expect(failed.error?.issues[0].path).toEqual([ID.press]);
	});
});

describe('number answers', () => {
	const AGE = '50000000-0000-4000-8000-000000000001';
	const numbers: DocumentContent = {
		type: 'doc',
		content: [
			{
				type: 'documentField',
				attrs: {
					fieldId: AGE,
					fieldType: 'number',
					label: 'Alter',
					required: true,
					integer: true,
					min: 10,
					max: 25
				}
			}
		]
	};
	const issueOf = (value: AnswerValue) =>
		answerIssues({ content: numbers, facts: adult, answers: { [AGE]: value } })[0]?.code;

	it('takes whole numbers within the bounds', () => {
		expect(issueOf(16)).toBeUndefined();
	});

	it('refuses fractions, numbers out of bounds and other values', () => {
		expect(issueOf(16.5)).toBe('invalid');
		expect(issueOf(9)).toBe('invalid');
		expect(issueOf(26)).toBe('invalid');
		expect(issueOf(Number.NaN)).toBe('invalid');
		expect(issueOf('16')).toBe('invalid');
	});
});

describe('answerLines', () => {
	it('reads answers back in field order, choices by their labels, unanswered left out', () => {
		const lines = answerLines({
			content,
			answers: { [ID.channel]: [ID.optSocial], [ID.photo]: true, unknown: 'x' }
		});
		expect(lines.map((line) => line.fieldId)).toEqual([ID.photo, ID.channel]);
		expect(lines[0]?.value).toBe(true);
		expect(lines[1]?.value).toBe('Social Media');
	});

	it('gives nothing for answers that are not answers', () => {
		expect(answerLines({ content, answers: 'broken' })).toEqual([]);
	});
});
