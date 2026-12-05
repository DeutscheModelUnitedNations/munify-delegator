import { describe, expect, it } from 'vitest';
import {
	contentIssues,
	fieldsOf,
	linkedDocumentIdsOf,
	mapDocumentLinks,
	meaningsOf
} from '#lib/documents/schema';
import { MEDIA_FORMS, MEDIA_PURPOSES } from '#lib/documents/meanings';
import { DOCUMENT_TEMPLATES, TEMPLATE_ID } from './documentTemplates';

describe('DOCUMENT_TEMPLATES', () => {
	it.each(DOCUMENT_TEMPLATES.map((t) => [t.title, t] as const))(
		'%s can be published',
		(_, template) => {
			expect(contentIssues({ content: template.content, kind: template.kind })).toEqual([]);
		}
	);

	it('links only reference templates', () => {
		const references = new Set(
			DOCUMENT_TEMPLATES.filter((t) => t.kind === 'REFERENCE').map((t) => t.id)
		);
		for (const template of DOCUMENT_TEMPLATES)
			for (const id of linkedDocumentIdsOf(template.content)) expect(references.has(id)).toBe(true);
	});

	it('asks for every media meaning, and the contract for accepted terms', () => {
		const byId = new Map(DOCUMENT_TEMPLATES.map((t) => [t.id, t]));
		expect(meaningsOf(byId.get(TEMPLATE_ID.media)!.content).sort()).toEqual(
			[...MEDIA_FORMS, ...MEDIA_PURPOSES].sort()
		);
		const contractFields = fieldsOf(byId.get(TEMPLATE_ID.contract)!.content);
		expect(contractFields).toHaveLength(1);
		expect(contractFields[0]).toMatchObject({ meaning: 'termsAccepted', required: true });
	});

	it('keeps field ids unique across templates', () => {
		const ids = DOCUMENT_TEMPLATES.flatMap((t) => fieldsOf(t.content).map((f) => f.fieldId));
		expect(new Set(ids).size).toBe(ids.length);
	});
});

describe('mapDocumentLinks', () => {
	it('points links at the copies and leaves unknown ones', () => {
		const contract = DOCUMENT_TEMPLATES.find((t) => t.id === TEMPLATE_ID.contract)!;
		const copy = 'conference-1-document-terms';
		const mapped = mapDocumentLinks({
			content: contract.content,
			target: (id) => (id === TEMPLATE_ID.terms ? copy : undefined)
		});
		expect(linkedDocumentIdsOf(mapped).sort()).toEqual([copy, TEMPLATE_ID.privacy].sort());
		expect(linkedDocumentIdsOf(contract.content)).toContain(TEMPLATE_ID.terms);
		expect(contentIssues({ content: mapped, kind: 'SIGNED' })).toEqual([]);
	});
});
