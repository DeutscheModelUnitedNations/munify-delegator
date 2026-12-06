import { describe, expect, it } from 'vitest';
import {
	documentApplies,
	documentStatusOf,
	documentsStatusOf,
	postalStatusOfDocuments,
	postalStatusOfEntries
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
		expect(documentStatusOf({ ...base, review: 'NEEDS_HUMAN_REVIEW' })).toBe('IN_REVIEW');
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

describe('postalStatusOfDocuments', () => {
	it('is done only when complete, a problem only for one', () => {
		expect(postalStatusOfDocuments('COMPLETE')).toBe('DONE');
		expect(postalStatusOfDocuments('PROBLEM')).toBe('PROBLEM');
		expect(postalStatusOfDocuments('AWAITING_GUARDIAN')).toBe('PENDING');
		expect(postalStatusOfDocuments('IN_REVIEW')).toBe('PENDING');
	});
});

describe('postalStatusOfEntries', () => {
	it('sums the entries up as done, pending or a problem', () => {
		expect(postalStatusOfEntries([{ status: 'COMPLETE' }, { status: 'NOT_REQUIRED' }])).toBe(
			'DONE'
		);
		expect(postalStatusOfEntries([{ status: 'COMPLETE' }, { status: 'AWAITING_GUARDIAN' }])).toBe(
			'PENDING'
		);
		expect(postalStatusOfEntries([{ status: 'PROBLEM' }, { status: 'OPEN' }])).toBe('PROBLEM');
	});

	it('knows nothing without entries, and reads an unknown status as open', () => {
		expect(postalStatusOfEntries([])).toBeUndefined();
		expect(postalStatusOfEntries([{ status: 'SOMETHING_NEW' }])).toBe('PENDING');
	});
});
