import { describe, expect, it } from 'vitest';
import { documentChanges } from './diff';
import { mediaDocument } from './testContent';

describe('documentChanges', () => {
	it('finds nothing between equal documents', () => {
		expect(documentChanges({ before: mediaDocument(), after: mediaDocument() })).toEqual([]);
	});

	it('names changed text and fields', () => {
		const after = mediaDocument();
		after.content?.splice(0, 1, {
			type: 'paragraph',
			content: [{ type: 'text', text: 'Ich willige ein.' }]
		});
		const nodes = after.content ?? [];
		nodes[5] = { ...nodes[5], attrs: { ...nodes[5].attrs, label: 'Presse und Rundfunk' } };
		nodes.splice(7, 1);
		expect(documentChanges({ before: mediaDocument(), after })).toEqual([
			{ kind: 'text' },
			{ kind: 'fieldChanged', label: 'Presse und Rundfunk' },
			{ kind: 'fieldRemoved', label: 'Einschränkungen' }
		]);
	});

	it('names an added field without a text change', () => {
		const after = mediaDocument();
		after.content?.push({
			type: 'documentField',
			attrs: {
				fieldId: '20000000-0000-4000-8000-000000000009',
				fieldType: 'checkbox',
				label: 'Neu',
				required: false
			}
		});
		expect(documentChanges({ before: mediaDocument(), after })).toEqual([
			{ kind: 'fieldAdded', label: 'Neu' }
		]);
	});
});
