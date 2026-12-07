import { describe, expect, it } from 'vitest';
import { documentsProgress, formalitiesOf, goesByPost, isOpen } from './formalities';

const openKeys = (args: Parameters<typeof formalitiesOf>[0]) =>
	formalitiesOf(args)
		.filter(isOpen)
		.map(({ key }) => key);

describe('formalitiesOf', () => {
	it('has nothing open once the fee is paid and the documents are complete', () => {
		expect(openKeys({ paymentStatus: 'DONE', documents: ['COMPLETE', 'NOT_REQUIRED'] })).toEqual(
			[]
		);
		expect(openKeys({ paymentStatus: 'DONE', documents: [] })).toEqual([]);
	});

	it('lists what is pending or a problem, the payment first', () => {
		expect(openKeys({ paymentStatus: undefined, documents: ['COMPLETE', 'OPEN'] })).toEqual([
			'paymentStatus',
			'documents'
		]);
		expect(
			formalitiesOf({ paymentStatus: 'NEEDS_HUMAN_REVIEW', documents: ['PROBLEM'] })
		).toEqual([
			{ key: 'paymentStatus', state: 'problem' },
			{ key: 'documents', state: 'problem' }
		]);
	});

	it('waits for the guardians as for the person', () => {
		expect(formalitiesOf({ paymentStatus: 'DONE', documents: ['AWAITING_GUARDIAN'] })[1]).toEqual({
			key: 'documents',
			state: 'pending'
		});
	});
});

describe('documentsProgress', () => {
	it('counts the documents that ask for a signature, complete ones done', () => {
		expect(documentsProgress(['COMPLETE', 'OPEN', 'NOT_REQUIRED', 'AWAITING_GUARDIAN'])).toEqual({
			done: 1,
			total: 3
		});
		expect(documentsProgress([])).toEqual({ done: 0, total: 0 });
	});
});

describe('goesByPost', () => {
	const nothing = {
		guardianSheet: false,
		sentAt: null,
		arrivedAt: null,
		documentNumber: null,
		scans: 0
	};

	it('leaves the post out for an adult with nothing posted', () => {
		expect(goesByPost({ ...nothing, minor: false })).toBe(false);
	});

	it('shows the post for a minor, and while the age is unknown', () => {
		expect(goesByPost({ ...nothing, minor: true })).toBe(true);
		expect(goesByPost({ ...nothing, minor: undefined })).toBe(true);
	});

	it('shows what an adult has on record from the paper flow', () => {
		expect(goesByPost({ ...nothing, minor: false, scans: 1 })).toBe(true);
		expect(goesByPost({ ...nothing, minor: false, documentNumber: 12 })).toBe(true);
		expect(goesByPost({ ...nothing, minor: false, sentAt: new Date() })).toBe(true);
		expect(goesByPost({ ...nothing, minor: false, arrivedAt: new Date() })).toBe(true);
		expect(goesByPost({ ...nothing, minor: false, guardianSheet: true })).toBe(true);
	});
});
