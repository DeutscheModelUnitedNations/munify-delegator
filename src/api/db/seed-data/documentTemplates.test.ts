import { describe, expect, it } from 'vitest';
import {
	contentIssues,
	fieldsOf,
	linkedDocumentIdsOf,
	mapDocumentLinks
} from '#lib/documents/schema';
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

	it('asks the contract to accept the terms, and the media consent for every form and purpose', () => {
		const byId = new Map(DOCUMENT_TEMPLATES.map((t) => [t.id, t]));
		const contractFields = fieldsOf(byId.get(TEMPLATE_ID.contract)!.content);
		expect(contractFields).toHaveLength(2);
		expect(contractFields[0]).toMatchObject({ fieldType: 'checkbox', required: true });
		expect(fieldsOf(byId.get(TEMPLATE_ID.media)!.content)).toHaveLength(13);
	});

	it('has the guardians sign the contract and the media consent, no reference document', () => {
		const signing = DOCUMENT_TEMPLATES.filter((t) => t.guardiansSign).map((t) => t.id);
		expect(signing.sort()).toEqual([TEMPLATE_ID.contract, TEMPLATE_ID.media].sort());
	});

	it('marks no field for their consent any more: they sign the whole document', () => {
		for (const template of DOCUMENT_TEMPLATES)
			expect(JSON.stringify(template.content)).not.toContain('guardianConsent');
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
