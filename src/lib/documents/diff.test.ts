import { describe, expect, it } from 'vitest';
import type { GuideNode } from '#lib/guide/document';
import { documentChanges } from './diff';
import { ID, mediaDocument } from './testContent';

const sectionAt = (doc: ReturnType<typeof mediaDocument>, index: number): GuideNode => {
	const node = doc.content?.[index];
	if (!node) throw new Error('missing node');
	return node;
};

describe('documentChanges', () => {
	it('finds nothing between equal documents', () => {
		expect(documentChanges({ before: mediaDocument(), after: mediaDocument() })).toEqual([]);
	});

	it('names changed text, conditions and fields', () => {
		const after = mediaDocument();
		after.content?.splice(0, 1, {
			type: 'paragraph',
			content: [{ type: 'text', text: 'Ich willige ein.' }]
		});
		const purposes = sectionAt(after, 2);
		purposes.attrs = { ...purposes.attrs, condition: undefined };
		const fields = purposes.content ?? [];
		fields[0] = { ...fields[0], attrs: { ...fields[0].attrs, label: 'Presse und Rundfunk' } };
		fields.splice(2, 1);
		expect(documentChanges({ before: mediaDocument(), after })).toEqual([
			{ kind: 'sectionText', title: '' },
			{ kind: 'sectionCondition', title: 'Zwecke' },
			{ kind: 'fieldChanged', label: 'Presse und Rundfunk' },
			{ kind: 'fieldRemoved', label: 'Einschränkungen' }
		]);
	});

	it('names added and removed sections', () => {
		const after = mediaDocument();
		after.content?.splice(1, 1);
		after.content?.push({
			type: 'documentSection',
			attrs: { sectionId: ID.terms, title: 'Neu' },
			content: [{ type: 'paragraph', content: [{ type: 'text', text: 'x' }] }]
		});
		const kinds = documentChanges({ before: mediaDocument(), after }).map((c) => c.kind);
		expect(kinds).toEqual(['sectionAdded', 'sectionRemoved', 'fieldRemoved']);
	});
});
