import { describe, expect, test, vi } from 'vitest';
import { signClaims, type SignedCodeClaims } from '#lib/signedCode/signedCode';

vi.mock('#lib/api/rumbleClient/client', () => ({ client: {} }));

const { checkInvitationLetter, letterFacts } = await import('./verifyInvitationLetter');

const pair = await crypto.subtle.generateKey('Ed25519', true, ['sign', 'verify']);
const { x } = await crypto.subtle.exportKey('jwk', pair.publicKey);
const keys = new Map([[1, x ?? '']]);
const other = await crypto.subtle.generateKey('Ed25519', true, ['sign', 'verify']);
const otherKeys = new Map([[1, (await crypto.subtle.exportKey('jwk', other.publicKey)).x ?? '']]);

const sign = (claims: SignedCodeClaims) =>
	signClaims({
		claims,
		kid: 1,
		sign: async (bytes) =>
			new Uint8Array(await crypto.subtle.sign('Ed25519', pair.privateKey, bytes))
	});

const letter = {
	t: 'MUNBW 2027',
	s: Date.UTC(2027, 4, 13),
	e: Date.UTC(2027, 4, 17),
	r: 'Maria Kowalska',
	g: 'Felix Beispiel',
	p: [['Maria Kowalska', 3684], ['Aiko Tanaka']] satisfies ([string] | [string, number])[]
};

describe('letterFacts', () => {
	test('reads who issued it to whom, when, and whom it names', () => {
		expect(letterFacts({ letter, issuedAt: 1_800_000_000, kind: 'INVITATION' })).toEqual({
			kind: 'INVITATION',
			issuedAt: new Date(1_800_000_000_000),
			recipient: 'Maria Kowalska',
			signer: 'Felix Beispiel',
			conference: 'MUNBW 2027',
			start: new Date(letter.s),
			end: new Date(letter.e),
			people: [
				{ name: 'Maria Kowalska', birthday: new Date(Date.UTC(1980, 1, 2)) },
				{ name: 'Aiko Tanaka', birthday: undefined }
			]
		});
	});
});

describe('checkInvitationLetter', () => {
	test('a genuine letter states its content', async () => {
		const code = await sign({ kind: 'invitationLetter', issuedAt: 1_790_000_000, letter });
		expect((await checkInvitationLetter({ code, keys }))?.recipient).toBe('Maria Kowalska');
		const exemption = await sign({
			kind: 'invitationLetter',
			issuedAt: 1_790_000_000,
			letter: { ...letter, d: 'x' }
		});
		expect((await checkInvitationLetter({ code: exemption, keys }))?.kind).toBe(
			'EXEMPTION_REQUEST'
		);
	});

	test('a certificate or a forged letter is no letter', async () => {
		const certificate = await sign({
			kind: 'certificate',
			issuedAt: 0,
			certificate: { n: 'A', t: 'T', s: 0, e: 0 }
		});
		expect(await checkInvitationLetter({ code: certificate, keys })).toBeUndefined();
		const code = await sign({ kind: 'invitationLetter', issuedAt: 0, letter });
		expect(await checkInvitationLetter({ code, keys: otherKeys })).toBeUndefined();
		expect(await checkInvitationLetter({ code: 'garbage', keys })).toBeUndefined();
	});
});
