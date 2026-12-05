import { describe, expect, it } from 'vitest';
import { mediaDocument } from '#lib/documents/testContent';
import { isSnapshot, signaturePdfInput } from './signaturePdf';

const signature = {
	signedAt: new Date('2027-03-01T09:30:00Z'),
	signerName: 'Ada Lovelace',
	ip: '203.0.113.5',
	userAgent: 'Firefox',
	answers: { consent: true },
	detailsSnapshot: { minor: true, placeholders: { Name: 'Ada Lovelace' } },
	signatureFile: { key: 'k' },
	version: { number: 3, hash: 'abc', content: mediaDocument(), title: 'Medien' },
	participant: {
		conference: { title: 'MUN-SH 2027', timezone: 'Europe/Berlin' },
		delegationMember: null,
		singleParticipant: { id: 's' },
		conferenceSupervisor: null
	}
};

describe('signaturePdfInput', () => {
	it('prints the details and the proof from the moment of signing', () => {
		const input = signaturePdfInput({
			signature,
			references: [],
			signatureImage: 'signature.svg',
			branding: { brand: 'mun-sh', lang: 'de' }
		});
		expect(input.facts).toEqual({ minor: true, participation: 'SINGLE' });
		expect(input.placeholders.Name).toBe('Ada Lovelace');
		expect(input.answers).toEqual({ consent: true });
		expect(input.signer).toMatchObject({
			name: 'Ada Lovelace',
			signedAt: expect.stringContaining('10:30'),
			ip: '203.0.113.5',
			signatureImage: 'signature.svg'
		});
		expect(input.brand).toBe('mun-sh');
	});

	it('falls back for old or broken rows', () => {
		const input = signaturePdfInput({
			signature: {
				...signature,
				signerName: null,
				answers: 'broken',
				detailsSnapshot: null,
				signatureFile: null,
				participant: { ...signature.participant, singleParticipant: null }
			},
			references: [],
			signatureImage: undefined,
			branding: undefined
		});
		expect(input.facts).toEqual({ minor: false, participation: 'DELEGATE' });
		expect(input.answers).toEqual({});
		expect(input.signer.name).toBe('');
		expect(input.brand).toBe('dmun');
		expect(input.lang).toBe('de');
	});
});

describe('isSnapshot', () => {
	it('accepts only stored snapshots', () => {
		expect(isSnapshot({ minor: false, placeholders: {} })).toBe(true);
		expect(isSnapshot({ minor: 'no', placeholders: {} })).toBe(false);
		expect(isSnapshot(null)).toBe(false);
	});
});
