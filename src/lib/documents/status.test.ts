import { describe, expect, it } from 'vitest';
import {
	documentApplies,
	documentStatusOf,
	documentsStatusOf,
	documentsAdministrativeStatus,
	documentsAdministrativeStatusOfEntries
} from './status';

const base = {
	applies: true,
	review: undefined,
	signed: false,
	invalidated: false,
	inProgress: false,
	guardianOwed: false,
	guardianComplete: false
};

describe('documentStatusOf', () => {
	it('walks from open to complete', () => {
		expect(documentStatusOf({ ...base, applies: false })).toBe('NOT_REQUIRED');
		expect(documentStatusOf(base)).toBe('OPEN');
		expect(documentStatusOf({ ...base, inProgress: true })).toBe('IN_PROGRESS');
		expect(documentStatusOf({ ...base, invalidated: true, inProgress: true })).toBe('RESIGN');
		expect(documentStatusOf({ ...base, signed: true })).toBe('COMPLETE');
		expect(documentStatusOf({ ...base, signed: true, guardianOwed: true })).toBe(
			'AWAITING_GUARDIAN'
		);
		expect(
			documentStatusOf({ ...base, signed: true, guardianOwed: true, guardianComplete: true })
		).toBe('COMPLETE');
	});

	it('lets a review outweigh everything derived', () => {
		expect(documentStatusOf({ ...base, signed: true, review: 'PROBLEM' })).toBe('PROBLEM');
	});
});

describe('documentsStatusOf', () => {
	it('shows what weighs most', () => {
		expect(documentsStatusOf([])).toBe('NOT_REQUIRED');
		expect(documentsStatusOf(['NOT_REQUIRED', 'COMPLETE'])).toBe('COMPLETE');
		expect(documentsStatusOf(['COMPLETE', 'AWAITING_GUARDIAN'])).toBe('AWAITING_GUARDIAN');
		expect(documentsStatusOf(['OPEN', 'IN_PROGRESS', 'COMPLETE'])).toBe('IN_PROGRESS');
		expect(documentsStatusOf(['RESIGN', 'PROBLEM'])).toBe('PROBLEM');
	});
});

describe('documentApplies', () => {
	const doc = {
		kind: 'SIGNED',
		audience: ['DELEGATE'],
		conditionFacts: null,
		published: true,
		minor: false
	} as const;

	it('needs a signed, published document for the person’s part', () => {
		expect(documentApplies({ ...doc, participation: 'DELEGATE' })).toBe(true);
		expect(documentApplies({ ...doc, participation: 'SUPERVISOR' })).toBe(false);
		expect(documentApplies({ ...doc, participation: undefined })).toBe(false);
		expect(documentApplies({ ...doc, published: false, participation: 'DELEGATE' })).toBe(false);
		expect(documentApplies({ ...doc, kind: 'REFERENCE', participation: 'DELEGATE' })).toBe(false);
	});

	it('follows what of it shows (`conditionFacts`), at either age while the age is unknown', () => {
		const forMinors = {
			...doc,
			participation: 'DELEGATE',
			conditionFacts: ['DELEGATE:true', 'SINGLE:true', 'SUPERVISOR:true']
		} as const;
		expect(documentApplies({ ...forMinors, minor: true })).toBe(true);
		expect(documentApplies({ ...forMinors, minor: false })).toBe(false);
		expect(documentApplies({ ...forMinors, minor: undefined })).toBe(true);
	});
});

describe('documentsAdministrativeStatus', () => {
	it('is done only when complete, a problem only for one', () => {
		expect(documentsAdministrativeStatus('COMPLETE')).toBe('DONE');
		expect(documentsAdministrativeStatus('PROBLEM')).toBe('PROBLEM');
		expect(documentsAdministrativeStatus('AWAITING_GUARDIAN')).toBe('PENDING');
	});
});

describe('documentsAdministrativeStatusOfEntries', () => {
	it('sums the entries up as done, pending or a problem', () => {
		expect(
			documentsAdministrativeStatusOfEntries([{ status: 'COMPLETE' }, { status: 'NOT_REQUIRED' }])
		).toBe('DONE');
		expect(
			documentsAdministrativeStatusOfEntries([
				{ status: 'COMPLETE' },
				{ status: 'AWAITING_GUARDIAN' }
			])
		).toBe('PENDING');
		expect(
			documentsAdministrativeStatusOfEntries([{ status: 'PROBLEM' }, { status: 'OPEN' }])
		).toBe('PROBLEM');
	});

	it('knows nothing without entries, and reads an unknown status as open', () => {
		expect(documentsAdministrativeStatusOfEntries([])).toBeUndefined();
		expect(documentsAdministrativeStatusOfEntries([{ status: 'SOMETHING_NEW' }])).toBe('PENDING');
	});
});
