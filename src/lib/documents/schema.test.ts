import { describe, expect, it } from 'vitest';
import {
	contentIssues,
	documentContentSchemaFor,
	fieldsOf,
	type DocumentContent,
	copiesByTemplate
} from './schema';
import { ID, mediaDocument } from './testContent';

describe('fieldsOf', () => {
	it('lists every field in order, however deep', () => {
		expect(fieldsOf(mediaDocument()).map((f) => f.fieldId)).toEqual([
			ID.photo,
			ID.press,
			ID.channel,
			ID.reason
		]);
	});
});

describe('contentIssues', () => {
	it('accepts a sound document', () => {
		expect(contentIssues({ content: mediaDocument(), kind: 'SIGNED' })).toEqual([]);
		expect(documentContentSchemaFor('SIGNED').safeParse(mediaDocument()).success).toBe(true);
	});

	it('refuses fields in a reference document', () => {
		expect(contentIssues({ content: mediaDocument(), kind: 'REFERENCE' })).toContainEqual({
			code: 'fieldsInReference'
		});
	});

	it('refuses duplicate ids', () => {
		const doc = mediaDocument();
		const text = JSON.stringify(doc).replaceAll(ID.reason, ID.press);
		const issues = contentIssues({ content: JSON.parse(text), kind: 'SIGNED' });
		expect(issues).toContainEqual({ code: 'duplicateId', id: ID.press });
	});

	it('refuses conditions on later or unknown fields', () => {
		const doc: DocumentContent = JSON.parse(
			JSON.stringify(mediaDocument()).replace(
				`"label":"Fotos"`,
				`"label":"Fotos","condition":{"field":"${ID.reason}","filled":true}`
			)
		);
		expect(contentIssues({ content: doc, kind: 'SIGNED' })).toContainEqual({
			code: 'conditionReadsLaterField',
			id: ID.photo,
			field: ID.reason
		});
		const unknown = JSON.parse(
			JSON.stringify(mediaDocument()).replace(`"field":"${ID.photo}"`, `"field":"nope"`)
		);
		expect(contentIssues({ content: unknown, kind: 'SIGNED' })).toContainEqual({
			code: 'conditionReadsUnknownField',
			id: ID.press,
			field: 'nope'
		});
	});

	it('refuses bad attributes and nodes it does not know (former sections)', () => {
		const section = {
			type: 'doc',
			content: [{ type: 'documentSection', attrs: {}, content: [{ type: 'paragraph' }] }]
		};
		expect(documentContentSchemaFor('SIGNED').safeParse(section).success).toBe(false);
		const bad: DocumentContent = {
			type: 'doc',
			content: [{ type: 'documentField', attrs: { fieldType: 'checkbox' } }]
		};
		expect(contentIssues({ content: bad, kind: 'SIGNED' })).toEqual([
			{ code: 'badAttributes', node: 'documentField' }
		]);
	});

	it('refuses unknown nodes', () => {
		const doc = { type: 'doc', content: [{ type: 'embed' }] };
		expect(documentContentSchemaFor('SIGNED').safeParse(doc).success).toBe(false);
	});
});

describe('copiesByTemplate', () => {
	it('maps each template to its latest copy and skips documents of no template', () => {
		const map = copiesByTemplate([
			{ id: 'old', templateId: 't1' },
			{ id: 'own', templateId: null },
			{ id: 'new', templateId: 't1' },
			{ id: 'other', templateId: 't2' }
		]);
		expect([...map]).toEqual([
			['t1', 'new'],
			['t2', 'other']
		]);
	});
});
