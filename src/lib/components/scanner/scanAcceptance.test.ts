import { beforeEach, describe, expect, test, vi } from 'vitest';
import { acceptScan, judgeScan, userIdOfCode, type ScanAcceptance } from './scanAcceptance';
import {
	signClaims,
	verifySignedCode,
	type SignedCodeCheck,
	type SignedCodeClaims
} from '#lib/signedCode/signedCode';
import { findSheetPageOfCode } from '#lib/components/postal/sheetPageLookup';

vi.mock('#lib/api/signedCodeKeys', () => ({ loadSignedCodeKeys: vi.fn() }));
vi.mock('#lib/components/postal/sheetPageLookup', () => ({ findSheetPageOfCode: vi.fn() }));
vi.mock('#lib/signedCode/signedCode', async (importOriginal) => ({
	...(await importOriginal<typeof import('#lib/signedCode/signedCode')>()),
	looksLikeSignedCode: () => true,
	verifySignedCode: vi.fn()
}));

const attendance: ScanAcceptance = { conferenceId: 'mun', kinds: ['live'], printedNametags: true };
const postal: ScanAcceptance = { conferenceId: 'mun', kinds: ['print'], printedNametags: false };

const live = (conferenceId = 'mun'): SignedCodeCheck => ({
	valid: true,
	code: 'CODE',
	claims: { kind: 'live', userId: 'alice', conferenceId, issuedAt: 0, expiresAt: 1 }
});

describe('judgeScan', () => {
	test('a genuine code of its kind and conference leads to its holder', () => {
		expect(
			judgeScan({ text: 'x', format: 'qr_code', check: live(), acceptance: attendance })
		).toEqual({ accepted: true, code: 'CODE', userId: 'alice' });
	});

	test('a code of another kind or conference is refused', () => {
		expect(
			judgeScan({ text: 'x', format: 'qr_code', check: live(), acceptance: postal })
		).toMatchObject({ accepted: false });
		expect(
			judgeScan({ text: 'x', format: 'qr_code', check: live('other'), acceptance: attendance })
		).toMatchObject({ accepted: false });
	});

	test("a sheet's page leads to whose the server says it is, in its conference", () => {
		const print: SignedCodeCheck = {
			valid: true,
			code: 'CODE',
			claims: { kind: 'print', sheetId: 'sheet', document: 0 }
		};
		const sheetPage = {
			userId: 'alice',
			conferenceId: 'mun',
			sheetId: 'sheet',
			documentId: 'contract',
			guardianCount: 2
		};
		const judge = (found: Parameters<typeof judgeScan>[0]['sheetPage']) =>
			judgeScan({
				text: 'x',
				format: 'qr_code',
				check: print,
				sheetPage: found,
				acceptance: postal
			});
		expect(judge(sheetPage)).toEqual({ accepted: true, code: 'CODE', userId: 'alice', sheetPage });
		expect(judge({ ...sheetPage, conferenceId: 'other' })).toMatchObject({ accepted: false });
		expect(judge(null)).toMatchObject({ accepted: false });
		expect(judge('failed')).toMatchObject({ accepted: false });
		expect(
			judgeScan({ text: 'x', format: 'qr_code', check: print, sheetPage, acceptance: attendance })
		).toMatchObject({ accepted: false });
	});

	test('a certificate is no nametag', () => {
		const certificate: SignedCodeCheck = {
			valid: true,
			code: 'CODE',
			claims: { kind: 'certificate', issuedAt: 0, certificate: { n: 'A', t: 'T', s: 0, e: 0 } }
		};
		expect(
			judgeScan({ text: 'x', format: 'qr_code', check: certificate, acceptance: attendance })
		).toMatchObject({ accepted: false });
	});

	test.each(['forged', 'expired', 'unknownKey', 'malformed'] as const)(
		'a %s code is refused',
		(reason) => {
			expect(
				judgeScan({
					text: 'x',
					format: 'qr_code',
					check: { valid: false, reason },
					acceptance: attendance
				})
			).toMatchObject({ accepted: false });
		}
	);

	test('without the keys nothing signed is taken', () => {
		expect(
			judgeScan({ text: 'x', format: 'qr_code', check: 'noKey', acceptance: attendance })
		).toMatchObject({ accepted: false });
	});

	test('an unsigned QR or Data Matrix code is refused everywhere', () => {
		for (const format of ['qr_code', 'data_matrix']) {
			expect(
				judgeScan({ text: 'alice', format, check: null, acceptance: attendance })
			).toMatchObject({ accepted: false });
		}
	});

	test("a printed nametag's barcode counts only where the scanner takes those", () => {
		expect(
			judgeScan({ text: 'alice', format: 'code_128', check: null, acceptance: attendance })
		).toEqual({ accepted: true, code: 'alice', userId: 'alice' });
		expect(
			judgeScan({ text: 'alice', format: 'code_128', check: null, acceptance: postal })
		).toMatchObject({ accepted: false });
	});

	test('a person picked or typed in by hand is taken as the user id', () => {
		expect(judgeScan({ text: 'alice', format: null, check: null, acceptance: postal })).toEqual({
			accepted: true,
			code: 'alice',
			userId: 'alice'
		});
	});
});

describe('acceptScan', () => {
	const print: SignedCodeCheck = {
		valid: true,
		code: 'CODE',
		claims: { kind: 'print', sheetId: 'sheet', document: 0 }
	};
	const sheetPage = {
		userId: 'alice',
		conferenceId: 'mun',
		sheetId: 'sheet',
		documentId: 'contract',
		guardianCount: 1
	};
	const scan = (acceptance: ScanAcceptance) =>
		acceptScan({ text: ' CODE ', format: 'qr_code', acceptance });

	beforeEach(() => {
		vi.mocked(verifySignedCode).mockReset();
		vi.mocked(findSheetPageOfCode).mockReset();
	});

	test("asks the server whose a sheet's page is", async () => {
		vi.mocked(verifySignedCode).mockResolvedValue(print);
		vi.mocked(findSheetPageOfCode).mockResolvedValue(sheetPage);
		expect(await scan(postal)).toEqual({
			accepted: true,
			code: 'CODE',
			userId: 'alice',
			sheetPage
		});
		expect(findSheetPageOfCode).toHaveBeenCalledWith('CODE');
	});

	test('a failed lookup refuses the page', async () => {
		vi.mocked(verifySignedCode).mockResolvedValue(print);
		vi.mocked(findSheetPageOfCode).mockRejectedValue(new Error('offline'));
		expect(await scan(postal)).toMatchObject({ accepted: false });
	});

	test('asks nothing for codes the scanner does not take as pages', async () => {
		vi.mocked(verifySignedCode).mockResolvedValue(print);
		expect(await scan(attendance)).toMatchObject({ accepted: false });
		vi.mocked(verifySignedCode).mockResolvedValue(live());
		expect(await scan(postal)).toMatchObject({ accepted: false });
		vi.mocked(verifySignedCode).mockResolvedValue({ valid: false, reason: 'forged' });
		expect(await scan(postal)).toMatchObject({ accepted: false });
		expect(findSheetPageOfCode).not.toHaveBeenCalled();
	});

	test('without the keys nothing is asked', async () => {
		vi.mocked(verifySignedCode).mockRejectedValue(new Error('no keys'));
		expect(await scan(postal)).toMatchObject({ accepted: false });
		expect(findSheetPageOfCode).not.toHaveBeenCalled();
	});
});

describe('userIdOfCode', () => {
	/** Unverified: `userIdOfCode` only reads what an accepted code says. */
	const codeOf = (claims: SignedCodeClaims) =>
		signClaims({ claims, kid: 1, sign: async () => new Uint8Array(64) });

	test('a nametag or NSA card leads to its holder', async () => {
		const live = await codeOf({
			kind: 'live',
			userId: 'alice',
			conferenceId: 'mun',
			issuedAt: 0,
			expiresAt: 1
		});
		expect(userIdOfCode(live)).toBe('alice');
		const card = await codeOf({
			kind: 'nsaCard',
			userId: 'bob',
			conferenceId: 'mun',
			issuedAt: 0,
			expiresAt: 1,
			cardNumber: 7
		});
		expect(userIdOfCode(card)).toBe('bob');
	});

	test("a printed nametag's code is the user id, and a sheet's page names nobody", async () => {
		expect(userIdOfCode('alice')).toBe('alice');
		const page = await codeOf({ kind: 'print', sheetId: 'sheet', document: 0 });
		expect(userIdOfCode(page)).toBe(page);
	});
});
