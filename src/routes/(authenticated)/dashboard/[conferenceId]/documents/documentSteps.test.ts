import { describe, expect, it } from 'vitest';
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

	it('goes straight to done without documents to sign', () => {
		expect(documentSteps({ ...base, documents: [] }).open).toBe('done');
	});

	it('asks for the guardian sheet once everything is signed, then for posting it', () => {
		const signed = base.documents.map((document) => ({ ...document, signed: true }));
		const at = (guardians: { issued: boolean; posted: boolean }) =>
			documentSteps({ ...base, documents: signed, guardians }).open;
		expect(at({ issued: false, posted: false })).toBe('guardians');
		expect(at({ issued: true, posted: false })).toBe('post');
		expect(at({ issued: true, posted: true })).toBe('done');
	});
});
