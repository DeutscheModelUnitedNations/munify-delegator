import { describe, expect, test } from 'vitest';
import { pickPaperType, writablePaperTypes, type PaperTypeSettings } from './paperTypes';

const allOn: PaperTypeSettings = {
	nsaIntroductionPapers: true,
	nsaPositionPapers: true,
	nsaWorkingPapers: true,
	nationPositionPapers: true,
	nationWorkingPapers: true
};
const allOff: PaperTypeSettings = {
	nsaIntroductionPapers: false,
	nsaPositionPapers: false,
	nsaWorkingPapers: false,
	nationPositionPapers: false,
	nationWorkingPapers: false
};

describe('writablePaperTypes', () => {
	test('offers non-state actors all three types when on, in display order', () => {
		expect(writablePaperTypes({ settings: allOn, isNSA: true })).toEqual([
			'INTRODUCTION_PAPER',
			'POSITION_PAPER',
			'WORKING_PAPER'
		]);
	});

	test('never offers nations introduction papers', () => {
		expect(writablePaperTypes({ settings: allOn, isNSA: false })).toEqual([
			'POSITION_PAPER',
			'WORKING_PAPER'
		]);
	});

	test('leaves out the types switched off, per role kind', () => {
		const settings = { ...allOn, nsaIntroductionPapers: false, nationWorkingPapers: false };
		expect(writablePaperTypes({ settings, isNSA: true })).toEqual([
			'POSITION_PAPER',
			'WORKING_PAPER'
		]);
		expect(writablePaperTypes({ settings, isNSA: false })).toEqual(['POSITION_PAPER']);
	});

	test('offers nothing when everything is off', () => {
		expect(writablePaperTypes({ settings: allOff, isNSA: true })).toEqual([]);
		expect(writablePaperTypes({ settings: allOff, isNSA: false })).toEqual([]);
	});

	test('the database defaults: non-state actors position papers, nations position and working papers', () => {
		const defaults: PaperTypeSettings = {
			nsaIntroductionPapers: false,
			nsaPositionPapers: true,
			nsaWorkingPapers: false,
			nationPositionPapers: true,
			nationWorkingPapers: true
		};
		expect(writablePaperTypes({ settings: defaults, isNSA: true })).toEqual(['POSITION_PAPER']);
		expect(writablePaperTypes({ settings: defaults, isNSA: false })).toEqual([
			'POSITION_PAPER',
			'WORKING_PAPER'
		]);
	});
});

describe('pickPaperType', () => {
	test('takes the type asked for when it is offered', () => {
		expect(
			pickPaperType({
				requested: 'POSITION_PAPER',
				writable: ['INTRODUCTION_PAPER', 'POSITION_PAPER']
			})
		).toBe('POSITION_PAPER');
	});

	test('falls back to the first offered type, or none', () => {
		expect(pickPaperType({ requested: 'INTRODUCTION_PAPER', writable: ['POSITION_PAPER'] })).toBe(
			'POSITION_PAPER'
		);
		expect(pickPaperType({ requested: 'bogus', writable: ['WORKING_PAPER'] })).toBe(
			'WORKING_PAPER'
		);
		expect(pickPaperType({ requested: null, writable: [] })).toBeUndefined();
	});
});
