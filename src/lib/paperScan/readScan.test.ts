import { describe, expect, it } from 'vitest';
import { sheetAreas } from '#lib/documents/guardianSheet';
import { signClaims, type SignedCodeClaims } from '#lib/signedCode/signedCode';
import { pageOfCode, readPageOfCode } from './readScan';

const pair = await crypto.subtle.generateKey('Ed25519', true, ['sign', 'verify']);
const sign = (claims: SignedCodeClaims) =>
	signClaims({
		claims,
		kid: 1,
		sign: async (bytes) =>
			new Uint8Array(await crypto.subtle.sign('Ed25519', pair.privateKey, bytes))
	});
const print = { kind: 'print', sheetId: 'sheet', document: 0 } satisfies SignedCodeClaims;
const blank = { width: 100, height: 140, data: new Uint8ClampedArray(100 * 140 * 4).fill(255) };

describe('pageOfCode', () => {
	it("reads every sheet page where both guardians' lines are, before the sheet is known", async () => {
		expect(pageOfCode(await sign(print))).toEqual(sheetAreas(2));
	});
});

describe('readPageOfCode', () => {
	it("cannot read a sheet's page whose marks are not in the picture", async () => {
		expect(readPageOfCode({ picture: blank, code: await sign(print) })).toBeNull();
	});

	it('reads nothing off a code of another kind', async () => {
		const live = {
			kind: 'live',
			userId: 'ada',
			conferenceId: 'mun',
			issuedAt: 1,
			expiresAt: 2
		} satisfies SignedCodeClaims;
		expect(readPageOfCode({ picture: blank, code: await sign(live) })).toEqual([]);
	});
});
