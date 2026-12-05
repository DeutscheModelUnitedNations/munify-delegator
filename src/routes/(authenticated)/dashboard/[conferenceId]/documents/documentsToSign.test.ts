import { describe, expect, it } from 'vitest';
import { mediaDocument } from '#lib/documents/testContent';
import { documentsToSign } from './documentsToSign';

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
			signatures: [
				{ documentId: 'contract', signedAt },
				{ documentId: 'media', signedAt, invalidatedAt: signedAt, invalidatedReason: 'TEAM' }
			],
			progress: [
				{ documentId: 'media', versionId: 'v2', answers: { a: true }, sectionIndex: 1 },
				{ documentId: 'contract', versionId: 'v1', answers: { a: true }, sectionIndex: 3 }
			]
		});
		expect(contract.signed?.documentId).toBe('contract');
		expect(contract.invalidated).toBeUndefined();
		expect(contract.kept).toBeUndefined();
		expect(media.signed).toBeUndefined();
		expect(media.invalidated?.invalidatedReason).toBe('TEAM');
		expect(media.kept).toEqual({ answers: { a: true }, sectionIndex: 1 });
	});

	it('keeps nothing of answers it cannot read', () => {
		const [only] = documentsToSign({
			documents: [document('contract')],
			participation: 'DELEGATE',
			signatures: [],
			progress: [{ documentId: 'contract', versionId: 'v2', answers: 'broken', sectionIndex: 0 }]
		});
		expect(only.kept?.answers).toEqual({});
	});
});
