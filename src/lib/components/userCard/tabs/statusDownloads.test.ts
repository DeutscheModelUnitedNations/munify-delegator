import { describe, expect, test, vi } from 'vitest';

vi.mock('#lib/paraglide/runtime', () => ({ getLocale: () => 'de' }));
vi.mock('#lib/api/rumbleClient/client', () => ({ client: {} }));

const { certificateContentsOf, documentFileName } = await import('./statusDownloads');

const user = { givenName: 'Erika', familyName: 'Mustermann' };

describe('documentFileName', () => {
	test('names the file after the person, family name first', () => {
		expect(documentFileName({ user, document: 'certificate' })).toBe(
			'Mustermann_Erika_certificate.pdf'
		);
	});
});

describe('certificateContentsOf', () => {
	test('copies what the certificate prints', () => {
		expect(
			certificateContentsOf({
				code: 'token',
				fullName: 'Erika Mustermann',
				sessions: ['Day 1']
			})
		).toEqual({
			code: 'token',
			fullName: 'Erika Mustermann',
			sessions: ['Day 1']
		});
	});

	test('is undefined while the API cannot sign one', () => {
		expect(certificateContentsOf(null)).toBeUndefined();
		expect(certificateContentsOf({ code: null, fullName: 'A', sessions: [] })).toBeUndefined();
		expect(certificateContentsOf({ code: 'token', fullName: '', sessions: [] })).toBeUndefined();
	});
});
