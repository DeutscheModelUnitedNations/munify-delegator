import { describe, expect, it } from 'vitest';
import { IMPLICIT_SECTION_ID, type DocumentContent } from '#lib/documents/schema';
import { sectionNodes, showsIn, stringAttr } from './documentView';

const S1 = '0b9f0b3e-3c5a-4f37-9b1e-6d3d7f0a1c11';
const intro = { type: 'paragraph', content: [{ type: 'text', text: 'Hallo' }] };
const inside = { type: 'paragraph', content: [{ type: 'text', text: 'Drin' }] };
const section = {
	type: 'documentSection',
	attrs: { sectionId: S1, title: 'Eins' },
	content: [inside]
};
const content: DocumentContent = { type: 'doc', content: [intro, section] };

describe('sectionNodes', () => {
	it('shows all, one section, or the text outside sections', () => {
		expect(sectionNodes({ content, sectionId: undefined })).toEqual([intro, section]);
		expect(sectionNodes({ content, sectionId: S1 })).toEqual([inside]);
		expect(sectionNodes({ content, sectionId: IMPLICIT_SECTION_ID })).toEqual([intro]);
		expect(sectionNodes({ content, sectionId: 'gone' })).toEqual([]);
	});
});

describe('showsIn', () => {
	const state = {
		facts: { minor: true, participation: 'DELEGATE' as const },
		answers: {},
		issues: [],
		disabled: false,
		onAnswer: () => undefined
	};

	it('evaluates a condition against the person, and shows without one', () => {
		expect(showsIn({ state, condition: undefined })).toBe(true);
		expect(showsIn({ state, condition: { minor: true } })).toBe(true);
		expect(
			showsIn({
				state: { ...state, facts: { ...state.facts, minor: false } },
				condition: { minor: true }
			})
		).toBe(false);
	});
});

describe('stringAttr', () => {
	it('answers strings only', () => {
		expect(stringAttr('a')).toBe('a');
		expect(stringAttr(3)).toBe('');
	});
});
