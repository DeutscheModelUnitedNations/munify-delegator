import { describe, expect, it } from 'vitest';
import {
	fieldsBefore,
	fromEditorJson,
	fromRuleList,
	includesOnField,
	newField,
	ruleKindAvailable,
	ruleOfKind,
	toggledParticipation,
	fieldsBeforeSelection,
	sectionInsertPos,
	toRuleList,
	withOption
} from './editing';
import { contentIssues, fieldAttrsSchema } from './schema';
import { ID, mediaDocument } from './testContent';

let next = 0;
const id = () => `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`;

describe('newField', () => {
	it.each(['checkbox', 'choice', 'text', 'number', 'date'] as const)(
		'makes a sound %s',
		(fieldType) => {
			const field = newField({ fieldType, label: 'Neues Feld', optionLabel: 'Option 1', id });
			expect(fieldAttrsSchema.safeParse(field).success).toBe(true);
		}
	);
});

describe('fromEditorJson', () => {
	it('drops the null attributes TipTap writes on document nodes only', () => {
		const json = {
			type: 'doc' as const,
			content: [
				{ type: 'heading', attrs: { level: 2, id: null } },
				{
					type: 'documentField',
					attrs: {
						...newField({ fieldType: 'checkbox', label: 'X', optionLabel: '', id }),
						help: null,
						options: null
					}
				}
			]
		};
		const cleaned = fromEditorJson(json);
		expect(cleaned.content?.[0].attrs).toEqual({ level: 2, id: null });
		expect(cleaned.content?.[1].attrs).not.toHaveProperty('help');
		expect(contentIssues({ content: cleaned, kind: 'SIGNED' })).toEqual([]);
	});
});

describe('fieldsBefore', () => {
	it('lists the fields a node may read', () => {
		const content = mediaDocument();
		expect(fieldsBefore({ content, id: ID.intro }).map((f) => f.fieldId)).toEqual([]);
		expect(fieldsBefore({ content, id: ID.purposes }).map((f) => f.fieldId)).toEqual([ID.photo]);
		expect(fieldsBefore({ content, id: ID.reason }).map((f) => f.fieldId)).toEqual([
			ID.photo,
			ID.press,
			ID.channel
		]);
	});
});

describe('rule lists', () => {
	it('round-trips what the builder can show', () => {
		const list = {
			mode: 'any' as const,
			rules: [
				{ kind: 'minor' as const, minor: true },
				{ kind: 'filled' as const, field: 'a', filled: true },
				{ kind: 'includes' as const, field: 'b', optionId: 'o' }
			]
		};
		expect(toRuleList(fromRuleList(list))).toEqual(list);
		expect(fromRuleList({ mode: 'all', rules: [] })).toBeUndefined();
		expect(fromRuleList({ mode: 'all', rules: [{ kind: 'minor', minor: false }] })).toEqual({
			minor: false
		});
		expect(
			fromRuleList({ mode: 'all', rules: [{ kind: 'participation', participation: [] }] })
		).toBeUndefined();
	});

	it('gives up on what it cannot show', () => {
		expect(toRuleList({ not: { minor: true } })).toBeUndefined();
		expect(toRuleList({ all: [{ any: [{ minor: true }] }] })).toBeUndefined();
		expect(toRuleList(undefined)).toEqual({ mode: 'all', rules: [] });
	});
});

describe('condition rules', () => {
	const choice = {
		fieldId: 'c',
		fieldType: 'choice' as const,
		label: 'Wahl',
		required: false,
		multiple: false,
		options: [{ optionId: 'o1', label: 'Eins' }]
	};
	const text = {
		fieldId: 't',
		fieldType: 'text' as const,
		label: 'Text',
		required: false,
		multiline: false,
		maxLength: 10
	};

	it('makes rules only from fields they can read', () => {
		expect(ruleKindAvailable({ kind: 'minor', fields: [] })).toBe(true);
		expect(ruleKindAvailable({ kind: 'filled', fields: [] })).toBe(false);
		expect(ruleKindAvailable({ kind: 'includes', fields: [text] })).toBe(false);
		expect(ruleKindAvailable({ kind: 'includes', fields: [text, choice] })).toBe(true);
		expect(ruleOfKind({ kind: 'minor', fields: [] })).toEqual({ kind: 'minor', minor: true });
		expect(ruleOfKind({ kind: 'participation', fields: [] })).toEqual({
			kind: 'participation',
			participation: ['DELEGATE']
		});
		expect(ruleOfKind({ kind: 'filled', fields: [] })).toBeUndefined();
		expect(ruleOfKind({ kind: 'filled', fields: [text] })).toEqual({
			kind: 'filled',
			field: 't',
			filled: true
		});
		expect(ruleOfKind({ kind: 'includes', fields: [text, choice] })).toEqual({
			kind: 'includes',
			field: 'c',
			optionId: 'o1'
		});
		expect(ruleOfKind({ kind: 'includes', fields: [text] })).toBeUndefined();
	});

	it('moves an includes rule to another field and toggles participation', () => {
		const rule = { kind: 'includes' as const, field: 'x', optionId: 'y' };
		expect(includesOnField({ rule, field: choice })).toEqual({
			kind: 'includes',
			field: 'c',
			optionId: 'o1'
		});
		expect(includesOnField({ rule, field: text })).toBeUndefined();
		const participation = { kind: 'participation' as const, participation: ['DELEGATE' as const] };
		expect(toggledParticipation({ rule: participation, kind: 'SINGLE' })).toEqual({
			kind: 'participation',
			participation: ['DELEGATE', 'SINGLE']
		});
		expect(toggledParticipation({ rule: participation, kind: 'DELEGATE' })).toEqual({
			kind: 'participation',
			participation: []
		});
	});
});

describe('withOption', () => {
	const options = [
		{ optionId: 'a', label: 'A', meaning: 'mediaPhoto' as const },
		{ optionId: 'b', label: 'B' }
	];

	it('relabels one option and keeps the rest', () => {
		expect(withOption({ options, index: 1, label: 'Bee' })).toEqual([
			options[0],
			{ optionId: 'b', label: 'Bee' }
		]);
	});

	it('gives and takes meanings', () => {
		expect(withOption({ options, index: 1, meaning: 'mediaVideo' })[1]).toEqual({
			optionId: 'b',
			label: 'B',
			meaning: 'mediaVideo'
		});
		expect(withOption({ options, index: 0, meaning: null })[0]).toEqual({
			optionId: 'a',
			label: 'A'
		});
	});
});

describe('sectionInsertPos', () => {
	const cursorIn = (names: string[]) => ({
		depth: names.length,
		after: (depth: number) => depth * 100,
		node: (depth: number) => ({ type: { name: names[depth - 1] } })
	});

	it('puts a section after the section around the cursor', () => {
		expect(
			sectionInsertPos({ cursor: cursorIn(['documentSection', 'paragraph']), docSize: 999 })
		).toBe(100);
		expect(
			sectionInsertPos({ cursor: cursorIn(['bulletList', 'listItem', 'paragraph']), docSize: 999 })
		).toBe(100);
	});

	it('appends at the top of the document', () => {
		expect(sectionInsertPos({ cursor: cursorIn([]), docSize: 999 })).toBe(999);
	});
});

describe('fieldsBeforeSelection', () => {
	it('answers nothing without a selection', () => {
		expect(fieldsBeforeSelection({ content: undefined, id: 'x' })).toEqual([]);
		expect(fieldsBeforeSelection({ content: { type: 'doc', content: [] }, id: undefined })).toEqual(
			[]
		);
		expect(fieldsBeforeSelection({ content: { type: 'doc', content: [] }, id: 'x' })).toEqual([]);
	});
});
