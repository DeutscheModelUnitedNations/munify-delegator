import { describe, expect, it } from 'vitest';
import { DOCUMENT_STATUSES } from '#lib/documents/status';
import {
	DOCUMENT_STATUS_LOOK,
	asGuardianReading,
	documentMarkOptions,
	guardianReadingOptions,
	invalidationLabel,
	markOf,
	reviewOfMark
} from './documentRowOptions';

describe('documentMarkOptions', () => {
	it('offers the derived status as it stands while nothing is marked', () => {
		const [first, ...marks] = documentMarkOptions({ status: 'COMPLETE', review: null });
		expect(first).toMatchObject({ value: 'NONE', tone: 'success', icon: 'check-circle' });
		expect(marks.map((option) => option.value)).toEqual(['PROBLEM']);
	});

	it('offers taking the mark off once one is set', () => {
		const [first] = documentMarkOptions({ status: 'PROBLEM', review: 'PROBLEM' });
		expect(first).toMatchObject({ value: 'NONE', tone: 'neutral', icon: 'eraser' });
	});
});

describe('marks', () => {
	it('reads unknown reviews as no mark and maps back', () => {
		expect(markOf(undefined)).toBe('NONE');
		expect(markOf('SOMETHING')).toBe('NONE');
		expect(markOf('PROBLEM')).toBe('PROBLEM');
		expect(reviewOfMark('NONE')).toBeNull();
		expect(markOf('NEEDS_HUMAN_REVIEW')).toBe('NONE');
		expect(reviewOfMark('PROBLEM')).toBe('PROBLEM');
	});

	it('gives every status a look', () => {
		for (const status of DOCUMENT_STATUSES) expect(DOCUMENT_STATUS_LOOK[status]).toBeDefined();
	});
});

describe('guardian readings', () => {
	it('shows "not read" without offering it', () => {
		const options = guardianReadingOptions();
		expect(options.find((option) => option.value === 'NONE')?.unlisted).toBe(true);
		expect(options.filter((option) => !option.unlisted).map((option) => option.value)).toEqual([
			'YES',
			'NO',
			'UNCLEAR'
		]);
	});

	it('reads only known values', () => {
		expect(asGuardianReading('YES')).toBe('YES');
		expect(asGuardianReading('MAYBE')).toBeUndefined();
		expect(asGuardianReading(undefined)).toBeUndefined();
	});
});

describe('invalidationLabel', () => {
	it('names the team’s and the system’s reasons, never a reset', () => {
		expect(invalidationLabel('NEW_VERSION')).toBeTruthy();
		expect(invalidationLabel('DETAILS_CHANGED')).toBeTruthy();
		expect(invalidationLabel('TEAM')).toBeTruthy();
		expect(invalidationLabel('RESET')).toBeUndefined();
		expect(invalidationLabel(null)).toBeUndefined();
	});
});
