import { describe, expect, it } from 'vitest';
import type { DocumentField } from '#lib/documents/schema';
import { fromRuleList, type RuleList } from '#lib/documents/editing';
import { echoedDraft, editedField, shownField, shownRuleList, unstorablePaths } from './fieldDraft';

const text: DocumentField = {
	fieldId: '10000000-0000-4000-8000-000000000001',
	fieldType: 'text',
	label: 'Name',
	required: false,
	multiline: false,
	maxLength: 200
};

describe('the field panel draft', () => {
	it('keeps an empty label in the panel, not in the editor, until it is typed again', () => {
		const cleared = editedField({ next: { ...text, label: '' }, stored: text });
		expect(cleared.commit).toBe(false);
		expect(shownField({ draft: cleared.draft, stored: text }).label).toBe('');
		expect(unstorablePaths(cleared.draft.shown)).toEqual(new Set(['label']));

		const retyped = editedField({ next: { ...text, label: 'Vorname' }, stored: text });
		expect(retyped.commit).toBe(true);
		expect(shownField({ draft: retyped.draft, stored: { ...text, label: 'Vorname' } }).label).toBe(
			'Vorname'
		);
	});

	it('keeps a label with a trailing space being typed, which the editor reads back trimmed', () => {
		const typing = editedField({ next: { ...text, label: 'Vor ' }, stored: text });
		expect(typing.commit).toBe(true);
		expect(shownField({ draft: typing.draft, stored: { ...text, label: 'Vor' } }).label).toBe(
			'Vor '
		);
	});

	it('marks an emptied maximum length, an empty option and keeps the rest storable', () => {
		expect(unstorablePaths({ ...text, maxLength: Number.NaN })).toEqual(new Set(['maxLength']));
		const choice: DocumentField = {
			fieldId: text.fieldId,
			fieldType: 'choice',
			label: 'Wahl',
			required: false,
			multiple: false,
			options: [
				{ optionId: '20000000-0000-4000-8000-000000000001', label: 'A' },
				{ optionId: '20000000-0000-4000-8000-000000000002', label: ' ' }
			]
		};
		expect(unstorablePaths(choice)).toEqual(new Set(['options.1.label']));
	});

	it('shows the editor field once it holds something else (undo)', () => {
		const { draft } = editedField({ next: { ...text, label: '' }, stored: text });
		const undone = { ...text, required: true };
		expect(shownField({ draft, stored: undone })).toEqual(undone);
	});

	it('builds on its own copy until the editor reports the write, then follows an undo', () => {
		const first = editedField({ next: { ...text, label: 'Vorname' }, stored: text });
		// not reported yet: the editor still shows the old field
		expect(shownField({ draft: first.draft, stored: text }).label).toBe('Vorname');
		const second = editedField({
			next: { ...shownField({ draft: first.draft, stored: text }), required: true },
			stored: text,
			draft: first.draft
		});
		expect(second.draft.shown).toMatchObject({ label: 'Vorname', required: true });

		const written = { ...text, label: 'Vorname', required: true };
		const echoed = echoedDraft({ draft: second.draft, stored: written });
		expect(echoed?.echoed).toBe(true);
		// undone back to where it started: the editor's field wins
		expect(shownField({ draft: echoed, stored: text })).toEqual(text);
	});
});

describe('the rules a condition builder shows', () => {
	it('keeps "any" with one rule, which the condition cannot say', () => {
		const local: RuleList = { mode: 'any', rules: [{ kind: 'minor', minor: true }] };
		expect(shownRuleList({ local, condition: fromRuleList(local) })?.mode).toBe('any');
	});

	it('keeps a participation rule with nothing ticked', () => {
		const local: RuleList = {
			mode: 'all',
			rules: [
				{ kind: 'minor', minor: true },
				{ kind: 'participation', participation: [] }
			]
		};
		expect(fromRuleList(local)).toEqual({ minor: true });
		expect(shownRuleList({ local, condition: { minor: true } })?.rules).toHaveLength(2);
	});

	it('follows a condition changed elsewhere', () => {
		const local: RuleList = { mode: 'any', rules: [{ kind: 'minor', minor: true }] };
		expect(shownRuleList({ local, condition: { minor: false } })).toEqual({
			mode: 'all',
			rules: [{ kind: 'minor', minor: false }]
		});
		expect(shownRuleList({ local: undefined, condition: undefined })).toEqual({
			mode: 'all',
			rules: []
		});
	});
});
