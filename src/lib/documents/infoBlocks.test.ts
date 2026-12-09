import { describe, expect, it } from 'vitest';
import { answerIssues, visibleDocument } from './answers';
import { documentChanges } from './diff';
import { fieldsBefore } from './editing';
import { contentIssues, fieldsOf, parseDocumentContent, scopedFieldsOf } from './schema';
import { INFO_ID, infoDocument } from './testContent';

const adult = { minor: false, participation: 'SINGLE' } as const;
const minor = { minor: true, participation: 'SINGLE' } as const;
const content = infoDocument();

describe('fields inside sentences and info blocks', () => {
	it('reads both as fields, those in an info block with its condition', () => {
		expect(contentIssues({ content, kind: 'SIGNED' })).toEqual([]);
		expect(fieldsOf(content).map((f) => f.fieldId)).toEqual([INFO_ID.city, INFO_ID.school]);
		expect(scopedFieldsOf(content).map((f) => f.scope)).toEqual([[], [{ minor: true }]]);
	});

	it('shows and asks a field in an info block only while the block shows', () => {
		const shown = (facts: typeof adult | typeof minor) =>
			visibleDocument({ content, facts, answers: {} }).fields.map((f) => f.fieldId);
		expect(shown(adult)).toEqual([INFO_ID.city]);
		expect(shown(minor)).toEqual([INFO_ID.city, INFO_ID.school]);
		expect(answerIssues({ content, facts: adult, answers: { [INFO_ID.city]: 'Kiel' } })).toEqual(
			[]
		);
		expect(
			answerIssues({ content, facts: minor, answers: { [INFO_ID.city]: 'Kiel' } })
		).toMatchObject([{ fieldId: INFO_ID.school, code: 'required' }]);
	});

	it('refuses fields inside a sentence that need lines of their own', () => {
		const issues = (attrs: Record<string, unknown>) =>
			contentIssues({
				content: parseDocumentContent({
					type: 'doc',
					content: [{ type: 'paragraph', content: [{ type: 'documentInlineField', attrs }] }]
				}),
				kind: 'SIGNED'
			}).map((issue) => issue.code);
		const base = { fieldId: INFO_ID.city, label: 'X', required: false };
		expect(issues({ ...base, fieldType: 'number', integer: true })).toEqual([]);
		expect(issues({ ...base, fieldType: 'checkbox' })).toContain('badAttributes');
		expect(issues({ ...base, fieldType: 'text', multiline: true, maxLength: 10 })).toContain(
			'badAttributes'
		);
	});

	it('lets an info block read only the fields before it', () => {
		expect(fieldsBefore({ content, id: INFO_ID.minors }).map((f) => f.fieldId)).toEqual([
			INFO_ID.city
		]);
		const readsOwnField = parseDocumentContent({
			...content,
			content: content.content?.map((node) =>
				node.type === 'documentInfo'
					? {
							...node,
							attrs: { infoId: INFO_ID.minors, condition: { field: INFO_ID.school, filled: true } }
						}
					: node
			)
		});
		expect(contentIssues({ content: readsOwnField, kind: 'SIGNED' })).toContainEqual({
			code: 'conditionReadsLaterField',
			id: INFO_ID.minors,
			field: INFO_ID.school
		});
	});

	it('counts a changed info condition as a text change', () => {
		const after = parseDocumentContent({
			...content,
			content: content.content?.map((node) =>
				node.type === 'documentInfo'
					? { ...node, attrs: { infoId: INFO_ID.minors, condition: { minor: false } } }
					: node
			)
		});
		expect(documentChanges({ before: content, after })).toContainEqual({ kind: 'text' });
	});
});
