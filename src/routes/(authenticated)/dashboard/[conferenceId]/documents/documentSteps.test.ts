import { describe, expect, it } from 'vitest';
import type { OrderEntry } from '#lib/documents/steps';
import { documentSteps } from './documentSteps';

const base = {
	read: true,
	details: 'abc',
	confirmedDetails: 'abc',
	ofAge: true,
	confirmedOfAge: true,
	documents: [
		{ id: 'contract', signed: true },
		{ id: 'media', signed: false }
	]
};

describe('documentSteps', () => {
	it('opens the first unsigned document after the frame', () => {
		const { open, shown } = documentSteps(base);
		expect(open).toBe('document:media');
		expect(shown.map((step) => step.step)).toEqual([
			'info',
			'details',
			'age',
			'document:contract',
			'document:media'
		]);
	});

	it('signs a filled-in document in a step of its own, one step once signed', () => {
		const { open, all } = documentSteps({
			...base,
			documents: [base.documents[0], { id: 'media', signed: false, filled: true }]
		});
		expect(open).toBe('sign:media');
		expect(all).toEqual([
			'info',
			'details',
			'age',
			'document:contract',
			'document:media',
			'sign:media',
			'done'
		]);
	});

	it('asks again when the details changed since they were confirmed', () => {
		expect(documentSteps({ ...base, details: 'changed' }).open).toBe('details');
		expect(documentSteps({ ...base, details: undefined }).open).toBe('details');
	});

	it('leaves the age out without a birthday', () => {
		const { shown } = documentSteps({ ...base, ofAge: undefined, confirmedOfAge: undefined });
		expect(shown.map((step) => step.step)).not.toContain('age');
	});

	it('ends in done once everything is signed', () => {
		const { open } = documentSteps({
			...base,
			documents: base.documents.map((document) => ({ ...document, signed: true }))
		});
		expect(open).toBe('done');
	});

	it('goes straight to done without documents to sign, once the info is read', () => {
		expect(documentSteps({ ...base, documents: [] }).open).toBe('done');
	});

	it('does not count the info as read because there is nothing to sign', () => {
		expect(documentSteps({ ...base, read: false, documents: [] }).open).toBe('info');
	});

	it('counts the info as read once everything is signed, unless opened again', () => {
		const signed = base.documents.map((document) => ({ ...document, signed: true }));
		expect(documentSteps({ ...base, read: false, documents: signed }).open).toBe('done');
		const again = documentSteps({ ...base, read: false, rereading: true, documents: signed });
		expect(again.open).toBe('info');
		expect(again.shown.map((step) => step.step)).toEqual(['info']);
		// the info's overview still lists what follows
		expect(again.all).toEqual([
			'info',
			'details',
			'age',
			'document:contract',
			'document:media',
			'done'
		]);
	});

	it('asks for the guardian sheet once everything is signed, then for posting it', () => {
		const signed = base.documents.map((document) => ({ ...document, signed: true }));
		const at = (guardians: {
			issued: boolean;
			posted: boolean;
			addressSeen?: boolean;
			guideSeen?: boolean;
		}) => documentSteps({ ...base, documents: signed, guardians }).open;
		expect(at({ issued: false, posted: false })).toBe('guardians');
		expect(at({ issued: true, posted: false })).toBe('address');
		expect(at({ issued: true, posted: false, addressSeen: true })).toBe('guide');
		expect(at({ issued: true, posted: false, addressSeen: true, guideSeen: true })).toBe('post');
		// said it went: nothing of sending is asked again
		expect(at({ issued: true, posted: true })).toBe('done');
	});
});

describe('documentSteps in the order of the team list', () => {
	const entry = (id: string, step: OrderEntry['step'] = null, guardians = false): OrderEntry => ({
		id,
		step,
		kind: step ? 'REFERENCE' : 'SIGNED',
		needsGuardianSignature: guardians
	});

	it('puts the guardian sheet where the list has it and skips documents the person does not sign', () => {
		const { shown } = documentSteps({
			...base,
			guardians: { issued: false, posted: false },
			list: [
				entry('i', 'INFO'),
				entry('d', 'DETAILS'),
				entry('a', 'AGE'),
				entry('contract', null, true),
				entry('s', 'GUARDIAN_SHEET'),
				entry('other'),
				entry('media'),
				entry('p', 'GUARDIAN_POST'),
				entry('x', 'DONE')
			]
		});
		expect(shown.map((step) => step.step)).toEqual([
			'info',
			'details',
			'age',
			'document:contract',
			'guardians'
		]);
	});

	it('keeps the locked steps at start and end whatever the list says', () => {
		const { shown } = documentSteps({
			...base,
			documents: base.documents.map((document) => ({ ...document, signed: true })),
			guardians: { issued: true, posted: false },
			list: [
				entry('x', 'DONE'),
				entry('p', 'GUARDIAN_POST'),
				entry('contract'),
				entry('a', 'AGE'),
				entry('s', 'GUARDIAN_SHEET'),
				entry('d', 'DETAILS'),
				entry('media'),
				entry('i', 'INFO')
			]
		});
		expect(shown.map((step) => step.step)).toEqual([
			'info',
			'details',
			'age',
			'document:contract',
			'guardians',
			'document:media',
			'address'
		]);
	});

	it('leaves out sending the sheet in kiosk mode: once issued, everything is done there', () => {
		const { shown, all } = documentSteps({
			...base,
			documents: base.documents.map((document) => ({ ...document, signed: true })),
			guardians: { issued: true, posted: false },
			postSteps: false,
			list: [
				entry('i', 'INFO'),
				entry('d', 'DETAILS'),
				entry('a', 'AGE'),
				entry('contract', null, true),
				entry('media'),
				entry('s', 'GUARDIAN_SHEET'),
				entry('p', 'GUARDIAN_POST'),
				entry('x', 'DONE')
			]
		});
		expect(all).not.toContain('post');
		expect(all).not.toContain('address');
		expect(shown.at(-1)?.step).toBe('done');
	});
});
