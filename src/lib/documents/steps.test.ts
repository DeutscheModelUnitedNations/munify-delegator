import { describe, expect, it } from 'vitest';
import { flowOrder, stepOrderIssue, STEP_DEFAULTS, type OrderEntry } from './steps';

const step = (kind: OrderEntry['step']): OrderEntry => ({
	id: `step-${kind}`,
	step: kind,
	kind: 'REFERENCE',
	needsGuardianSignature: false
});
const signed = (id: string, needsGuardianSignature = false): OrderEntry => ({
	id,
	step: null,
	kind: 'SIGNED',
	needsGuardianSignature
});
const reference = (id: string): OrderEntry => ({
	id,
	step: null,
	kind: 'REFERENCE',
	needsGuardianSignature: false
});

const usual = [
	step('INFO'),
	step('DETAILS'),
	step('AGE'),
	signed('a', true),
	reference('terms'),
	signed('b'),
	step('GUARDIAN_SHEET'),
	step('GUARDIAN_POST'),
	step('DONE')
];

describe('stepOrderIssue', () => {
	it('accepts the usual order, and steps between documents within the limits', () => {
		expect(stepOrderIssue(usual)).toBeUndefined();
		// the sheet right after the last document asking guardians, info later on
		expect(
			stepOrderIssue([
				step('DETAILS'),
				step('AGE'),
				signed('a', true),
				step('GUARDIAN_SHEET'),
				step('INFO'),
				signed('b'),
				step('GUARDIAN_POST'),
				step('DONE')
			])
		).toBeUndefined();
	});

	it('names what breaks the flow', () => {
		const without = (id: string) => usual.filter((entry) => entry.id !== id);
		expect(stepOrderIssue([signed('a'), ...without('a')])).toBe('detailsAfterDocument');
		expect(stepOrderIssue([step('DETAILS'), signed('x'), step('AGE'), step('DONE')])).toBe(
			'ageAfterDocument'
		);
		expect(
			stepOrderIssue([
				...without('step-GUARDIAN_SHEET').slice(0, 3),
				step('GUARDIAN_SHEET'),
				...without('step-GUARDIAN_SHEET').slice(3)
			])
		).toBe('sheetBeforeGuardianDocument');
		expect(
			stepOrderIssue([
				...without('step-GUARDIAN_POST').slice(0, 6),
				step('GUARDIAN_POST'),
				...without('step-GUARDIAN_POST').slice(6)
			])
		).toBe('postBeforeSheet');
		expect(stepOrderIssue([step('DONE'), ...without('step-DONE')])).toBe('doneNotLast');
	});
});

describe('flowOrder', () => {
	const ids = (entries: readonly OrderEntry[]) =>
		flowOrder(entries).map((item) => ('step' in item ? item.step : item.documentId));

	it('follows the list and leaves references out', () => {
		expect(ids(usual)).toEqual([
			'INFO',
			'DETAILS',
			'AGE',
			'a',
			'b',
			'GUARDIAN_SHEET',
			'GUARDIAN_POST',
			'DONE'
		]);
	});

	it('puts steps a conference has no rows for at their usual places', () => {
		expect(ids([signed('a')])).toEqual([
			...STEP_DEFAULTS.filter((s) => s.sortOrder < 0).map((s) => s.step),
			'a',
			...STEP_DEFAULTS.filter((s) => s.sortOrder > 0).map((s) => s.step)
		]);
	});

	it('puts a list that broke the limits right', () => {
		expect(
			ids([
				step('DONE'),
				step('INFO'),
				signed('a'),
				step('DETAILS'),
				step('GUARDIAN_POST'),
				step('GUARDIAN_SHEET'),
				signed('b', true),
				step('AGE')
			])
		).toEqual(['INFO', 'DETAILS', 'AGE', 'a', 'b', 'GUARDIAN_SHEET', 'GUARDIAN_POST', 'DONE']);
	});
});
