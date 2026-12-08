import { describe, expect, it } from 'vitest';
import { mediaDocument } from '#lib/documents/testContent';
import { documentsToSign, paperOnlyOpen } from './documentsToSign';

const version = { id: 'v2', number: 2, content: mediaDocument() };
const document = (id: string, overrides: object = {}) => ({
	id,
	title: id,
	kind: 'SIGNED' as const,
	audience: ['DELEGATE' as const],
	currentVersion: version,
	...overrides
});
const signedAt = new Date('2026-12-01');

describe('documentsToSign', () => {
	it('lists published documents for the person with their signature and kept answers', () => {
		const [contract, media] = documentsToSign({
			documents: [
				document('contract'),
				document('media'),
				document('draft', { currentVersion: null }),
				document('terms', { kind: 'REFERENCE' }),
				document('supervisors', { audience: ['SUPERVISOR'] })
			],
			participation: 'DELEGATE',
			minor: false,
			signatures: [
				{ documentId: 'contract', signedAt },
				{ documentId: 'media', signedAt, invalidatedAt: signedAt, invalidatedReason: 'TEAM' }
			],
			progress: [
				{ documentId: 'media', versionId: 'v2', answers: { a: true } },
				{ documentId: 'contract', versionId: 'v1', answers: { a: true } }
			]
		});
		expect(contract.signed?.documentId).toBe('contract');
		expect(contract.invalidated).toBeUndefined();
		expect(contract.kept).toBeUndefined();
		expect(media.signed).toBeUndefined();
		expect(media.invalidated?.invalidatedReason).toBe('TEAM');
		expect(media.kept).toEqual({ answers: { a: true } });
	});

	it('tells nothing about signatures the person reset themselves', () => {
		const [media] = documentsToSign({
			documents: [document('media')],
			participation: 'DELEGATE',
			minor: false,
			signatures: [
				{ documentId: 'media', signedAt, invalidatedAt: signedAt, invalidatedReason: 'RESET' }
			],
			progress: []
		});
		expect(media.signed).toBeUndefined();
		expect(media.invalidated).toBeUndefined();
	});

	it('keeps nothing of answers it cannot read', () => {
		const [only] = documentsToSign({
			documents: [document('contract')],
			participation: 'DELEGATE',
			minor: false,
			signatures: [],
			progress: [{ documentId: 'contract', versionId: 'v2', answers: 'broken' }]
		});
		expect(only.kept?.answers).toEqual({});
	});

	it('leaves out documents that show nothing for the person', () => {
		const adultsOnly = { conditionFacts: ['DELEGATE:false', 'SINGLE:false', 'SUPERVISOR:false'] };
		const list = (minor: boolean | undefined) =>
			documentsToSign({
				documents: [document('adults', adultsOnly)],
				participation: 'DELEGATE',
				minor,
				signatures: [],
				progress: []
			}).map((entry) => entry.id);
		expect(list(false)).toEqual(['adults']);
		expect(list(true)).toEqual([]);
		expect(list(undefined)).toEqual(['adults']);
	});
});

describe('paper-only documents', () => {
	const documents = [document('record', { paperOnly: true }), document('contract')];
	const recorded = [{ documentId: 'record', via: 'PAPER' as const, signedAt }];

	it('are never offered for signing, and show once the team recorded them', () => {
		const ask = { documents, participation: 'DELEGATE' as const, minor: false, progress: [] };
		expect(documentsToSign({ ...ask, signatures: [] }).map(({ id }) => id)).toEqual(['contract']);
		expect(documentsToSign({ ...ask, signatures: recorded }).map(({ id }) => id)).toEqual([
			'record',
			'contract'
		]);
	});

	it('are named as open until recorded, for the people they ask', () => {
		const ask = { documents, minor: false };
		expect(
			paperOnlyOpen({ ...ask, participation: 'DELEGATE', signatures: [] }).map(({ id }) => id)
		).toEqual(['record']);
		expect(paperOnlyOpen({ ...ask, participation: 'DELEGATE', signatures: recorded })).toEqual([]);
		expect(paperOnlyOpen({ ...ask, participation: 'SINGLE', signatures: [] })).toEqual([]);
	});
});
