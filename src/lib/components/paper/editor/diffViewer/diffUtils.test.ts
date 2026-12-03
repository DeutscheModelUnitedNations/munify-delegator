import { describe, expect, it } from 'vitest';
import {
	computeDiff,
	computeDiffStats,
	extractTextFromTipTapJson,
	splitIntoDiffLines
} from './diffUtils';

describe('splitIntoDiffLines', () => {
	it('splits segments at newlines and marks the kind of change per line', () => {
		const lines = splitIntoDiffLines([
			{ text: 'same\nold', type: 'equal' },
			{ text: ' added', type: 'insert' },
			{ text: ' gone\n', type: 'delete' },
			{ text: 'tail', type: 'equal' }
		]);

		expect(lines.map((line) => line.changeType)).toEqual(['none', 'mixed', 'none']);
		expect(lines[1].parts.map((part) => part.text)).toEqual(['old', ' added', ' gone']);
		expect(lines[1].hasChange).toBe(true);
		expect(lines[2].parts).toEqual([{ text: 'tail', type: 'equal' }]);
	});

	it('keeps a line of only inserted text as an insert', () => {
		const [line] = splitIntoDiffLines([{ text: 'new', type: 'insert' }]);
		expect(line.changeType).toBe('insert');
	});

	it('returns no lines for no segments', () => {
		expect(splitIntoDiffLines([])).toEqual([]);
	});
});

/** A TipTap document of one paragraph per text. */
const doc = (...paragraphs: string[]) => ({
	type: 'doc',
	content: paragraphs.map((text) => ({ type: 'paragraph', content: [{ type: 'text', text }] }))
});

describe('computeDiff', () => {
	it('splits a change into what the before and after panels show', () => {
		const { beforeSegments, afterSegments } = computeDiff({
			beforeContent: doc('The council decides.'),
			afterContent: doc('The council firmly decides.')
		});

		expect(beforeSegments.map((segment) => segment.type)).not.toContain('insert');
		expect(afterSegments.map((segment) => segment.type)).not.toContain('delete');
		expect(afterSegments).toContainEqual({
			text: expect.stringContaining('firmly'),
			type: 'insert'
		});
		expect(beforeSegments.map((segment) => segment.text).join('')).toBe('The council decides.');
		expect(afterSegments.map((segment) => segment.text).join('')).toBe(
			'The council firmly decides.'
		);
	});

	it('marks removed text as deleted on the before side only', () => {
		const { beforeSegments, afterSegments } = computeDiff({
			beforeContent: doc('Keep this. Drop this.'),
			afterContent: doc('Keep this.')
		});

		expect(beforeSegments).toContainEqual({
			text: expect.stringContaining('Drop'),
			type: 'delete'
		});
		expect(afterSegments.map((segment) => segment.text).join('')).toBe('Keep this.');
	});

	it('shows identical documents as one unchanged segment on both sides', () => {
		const same = doc('Nothing changed.');
		expect(computeDiff({ beforeContent: same, afterContent: same })).toEqual({
			beforeSegments: [{ text: 'Nothing changed.', type: 'equal' }],
			afterSegments: [{ text: 'Nothing changed.', type: 'equal' }]
		});
	});
});

/** A resolution in the editor's current format, with one preamble and one operative clause. */
const resolution = (operative: string) => ({
	committeeName: 'Security Council',
	preamble: [{ id: 'p1', content: 'Recalling its resolutions,' }],
	operative: [{ id: 'o1', blocks: [{ type: 'text', id: 'b1', content: operative }] }]
});

describe('extractTextFromTipTapJson on resolutions', () => {
	it('serializes the clauses of a resolution', () => {
		const text = extractTextFromTipTapJson(resolution('Decides to remain seized.'));
		expect(text).toContain('Recalling its resolutions,');
		expect(text).toContain('Decides to remain seized.');
	});

	it('serializes a version saved without a committee name instead of dropping it', () => {
		const { committeeName: _committeeName, ...withoutName } = resolution('Urges all states.');
		expect(extractTextFromTipTapJson(withoutName)).toContain('Urges all states.');
	});

	it('falls back to the texts of a version the schema refuses instead of throwing', () => {
		const refused = {
			committeeName: 'Security Council',
			preamble: [{ id: 'p1', content: 'Noting with concern,' }],
			// a text block without an id is not a valid clause
			operative: [{ id: 'o1', blocks: [{ type: 'text', content: 'Calls upon members.' }] }]
		};
		expect(extractTextFromTipTapJson(refused)).toBe('Noting with concern,\nCalls upon members.');
	});

	it('leaves strings that are structure, not clause text, out of the fallback', () => {
		const legacy = {
			preamble: [{ id: 'p1', content: 'Recalling its resolutions,' }],
			operative: [{ id: 'o1', blocks: 'not a list' }]
		};
		expect(extractTextFromTipTapJson(legacy)).toBe('Recalling its resolutions,');
	});

	it('compares a refused version with a valid one by their texts, not by markup', () => {
		const valid = {
			committeeName: 'Security Council',
			preamble: [{ id: 'p1', content: 'Noting with concern,' }],
			operative: [
				{ id: 'o1', blocks: [{ type: 'text', id: 'b1', content: 'Calls upon members.' }] }
			]
		};
		const refused = {
			...valid,
			operative: [{ id: 'o1', blocks: [{ type: 'text', content: 'Calls upon members.' }] }]
		};
		expect(computeDiffStats({ beforeContent: refused, afterContent: valid })).toEqual({
			added: 0,
			removed: 0
		});
		expect(
			computeDiffStats({
				beforeContent: refused,
				afterContent: { ...valid, preamble: [{ id: 'p1', content: 'Noting with grave concern,' }] }
			})
		).toEqual({ added: 'grave '.length, removed: 0 });
	});
});
