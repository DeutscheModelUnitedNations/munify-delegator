import { describe, expect, it } from 'vitest';
import {
	contentIssues,
	documentContentSchemaFor,
	fieldsOf,
	IMPLICIT_SECTION_ID,
	meaningsOf,
	sectionsOf,
	type DocumentContent,
	copiesByTemplate
} from './schema';
import { ID, mediaDocument } from './testContent';

describe('sectionsOf', () => {
	it('puts text outside sections into an implicit first section', () => {
		const sections = sectionsOf(mediaDocument());
		expect(sections.map((s) => s.sectionId)).toEqual([IMPLICIT_SECTION_ID, ID.intro, ID.purposes]);
		expect(sections[0].implicit).toBe(true);
		expect(fieldsOf(mediaDocument()).map((f) => f.fieldId)).toEqual([
			ID.photo,
			ID.press,
			ID.channel,
			ID.reason
		]);
	});

	it('leaves the implicit section out when only sections exist', () => {
		const doc = mediaDocument();
		doc.content = doc.content?.slice(1);
		expect(sectionsOf(doc)[0].sectionId).toBe(ID.intro);
	});
});

describe('meaningsOf', () => {
	it('collects field and option meanings', () => {
		expect(meaningsOf(mediaDocument()).sort()).toEqual(
			['mediaPhoto', 'mediaPress', 'mediaSocial', 'mediaWebsite'].sort()
		);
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
				`"title":"Formen"`,
				`"title":"Formen","condition":{"field":"${ID.reason}","filled":true}`
			)
		);
		expect(contentIssues({ content: doc, kind: 'SIGNED' })).toContainEqual({
			code: 'conditionReadsLaterField',
			id: ID.intro,
			field: ID.reason
		});
		const unknown = JSON.parse(
			JSON.stringify(mediaDocument()).replace(`"field":"${ID.photo}"`, `"field":"nope"`)
		);
		expect(contentIssues({ content: unknown, kind: 'SIGNED' })).toContainEqual({
			code: 'conditionReadsUnknownField',
			id: ID.purposes,
			field: 'nope'
		});
	});

	it('refuses nested sections and bad attributes', () => {
		const doc = mediaDocument();
		const nested: DocumentContent = {
			type: 'doc',
			content: [{ ...doc.content![1], content: [doc.content![2]] }]
		};
		expect(contentIssues({ content: nested, kind: 'SIGNED' })).toContainEqual({
			code: 'nestedSection'
		});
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
