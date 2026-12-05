import { describe, expect, it } from 'vitest';
import type { ContentIssue } from '#lib/documents/schema';
import { ID, mediaDocument } from '#lib/documents/testContent';
import { contentIssueText } from './contentIssueText';

describe('contentIssueText', () => {
	const content = mediaDocument();
	const text = (issue: ContentIssue) => contentIssueText({ issue, content });

	it('names the field or section an issue is about', () => {
		expect(text({ code: 'duplicateId', id: ID.photo })).toContain('Fotos');
		expect(text({ code: 'conditionTooDeep', id: ID.purposes })).toContain('Zwecke');
		expect(text({ code: 'conditionReadsLaterField', id: ID.photo, field: ID.press })).toContain(
			'Presse'
		);
		expect(text({ code: 'boundsReversed', id: 'unknown-id' })).toContain('unknown-id');
	});

	it('has words for every issue', () => {
		const issues: ContentIssue[] = [
			{ code: 'tooDeep' },
			{ code: 'tooLong' },
			{ code: 'nestedSection' },
			{ code: 'badAttributes', node: 'documentField' },
			{ code: 'conditionReadsUnknownField', id: ID.photo, field: 'x' },
			{ code: 'fieldsInReference' },
			{ code: 'meaningOnWrongType', id: ID.reason }
		];
		for (const issue of issues) expect(text(issue).length).toBeGreaterThan(0);
	});
});
