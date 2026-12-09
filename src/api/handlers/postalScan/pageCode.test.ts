import { describe, expect, test, vi } from 'vitest';
import type { CheckCode } from '#lib/paperScan/intake/people';
import { sheetPageForCaller } from './pageCode';

vi.mock('#api/handlers/documentSignature/guardianSheetService', () => ({ findSheetPage: vi.fn() }));
vi.mock('#api/handlers/signedCode/signedCodeService', () => ({ verifyCode: vi.fn() }));

const page = {
	userId: 'alice',
	conferenceId: 'mun',
	sheetId: 'sheet',
	documentId: 'contract',
	guardianCount: 2
};
const found: CheckCode = async (code) => ({ valid: true, code, page });

describe('sheetPageForCaller', () => {
	test("answers the page where the caller may see its conference's", async () => {
		const mayLookUp = vi.fn(async () => true);
		expect(await sheetPageForCaller({ code: 'CODE', check: found, mayLookUp })).toEqual(page);
		expect(mayLookUp).toHaveBeenCalledWith('mun');
	});

	test('answers null where the caller may not', async () => {
		expect(
			await sheetPageForCaller({ code: 'CODE', check: found, mayLookUp: async () => false })
		).toBeNull();
	});

	test.each<[string, CheckCode]>([
		['not a code', async () => null],
		['forged', async () => ({ valid: false })],
		['of a sheet gone', async (code) => ({ valid: true, code, page: null })]
	])('answers null, asking nobody, for a code %s', async (_case, check) => {
		const mayLookUp = vi.fn(async () => true);
		expect(await sheetPageForCaller({ code: 'CODE', check, mayLookUp })).toBeNull();
		expect(mayLookUp).not.toHaveBeenCalled();
	});
});
