import { describe, expect, test } from 'vitest';
import type { SheetPage } from '#lib/documents/guardianSheet';
import type { SignedCodeCheck, SignedCodeClaims } from '#lib/signedCode/signedCode';
import { checkPageCode, placePage, readingsOf, unreadableOf, type CheckCode } from './people';
import type { ReadPage } from './pages';

const CONFERENCE = 'conf';
const signed = { field: 'sheetGuardian1Signature', state: 'yes' } as const;
const second = { field: 'sheetGuardian2Signature', state: 'no' } as const;

/** A sheet page of `userId` in `conferenceId`, for `guardianCount` guardians. */
const sheetPage = ({
	userId,
	conferenceId = CONFERENCE,
	guardianCount = 2
}: {
	userId: string;
	conferenceId?: string;
	guardianCount?: number;
}): SheetPage => ({
	userId,
	conferenceId,
	sheetId: `sheet-${userId}`,
	documentId: 'contract',
	guardianCount
});

/**
 * Codes of the tests: `ada`'s and `bob`'s sheet pages, another conference's, a nametag, a forgery,
 * a sheet gone, `solo` with one guardian.
 */
const check: CheckCode = async (text) => {
	if (text === 'forged') return { valid: false };
	if (text === 'nothing') return null;
	if (text === 'nametag' || text === 'gone') return { valid: true, code: text, page: null };
	if (text === 'elsewhere') {
		return { valid: true, code: text, page: sheetPage({ userId: text, conferenceId: 'other' }) };
	}
	if (text === 'solo') {
		return { valid: true, code: text, page: sheetPage({ userId: text, guardianCount: 1 }) };
	}
	// somebody in another conference that is scanned for: `ada@second`
	const [userId, conferenceId = CONFERENCE] = text.split('@');
	return { valid: true, code: text, page: sheetPage({ userId, conferenceId }) };
};

const place = ({
	codes = [],
	owner,
	...page
}: Partial<Pick<ReadPage, 'blank' | 'error'>> & { codes?: string[]; owner?: string }) =>
	placePage({
		page: {
			page: 3,
			blank: false,
			codes: codes.map((text) => ({ text, readings: [signed, second] })),
			...page
		},
		conferenceIds: new Set([CONFERENCE, 'second']),
		check,
		owner: owner === undefined ? undefined : { userId: owner, conferenceId: CONFERENCE }
	});

describe('placePage', () => {
	test('tells whose a page is by its code, in whichever of the conferences', async () => {
		expect(await place({ codes: ['ada'] })).toMatchObject({
			userId: 'ada',
			conferenceId: CONFERENCE,
			page: 3,
			code: 'ada',
			fields: [
				'sheetGuardian1PlaceDate',
				'sheetGuardian1Signature',
				'sheetGuardian2PlaceDate',
				'sheetGuardian2Signature'
			],
			readings: [signed, second],
			sheet: { sheetId: 'sheet-ada', documentId: 'contract' }
		});
		expect(await place({ codes: ['ada@second'] })).toMatchObject({
			userId: 'ada',
			conferenceId: 'second'
		});
	});

	test('takes the code that is ours where a page shows several', async () => {
		expect(await place({ codes: ['forged', 'nothing', 'ada'] })).toMatchObject({ userId: 'ada' });
	});

	test.each([
		['forged', 'otherCode'],
		['elsewhere', 'otherCode'],
		['nametag', 'otherCode'],
		['gone', 'otherCode'],
		// a code, but none of ours
		['nothing', 'noCode']
	])('says why a page with a code “%s” is nobody’s: %s', async (code, reason) => {
		expect(await place({ codes: [code] })).toBe(reason);
	});

	test('keeps only the first column of a sheet for one guardian', async () => {
		expect(await place({ codes: ['solo'] })).toMatchObject({
			fields: ['sheetGuardian1PlaceDate', 'sheetGuardian1Signature'],
			readings: [signed]
		});
	});

	test('tells an empty back, a page without a code and one that could not be read apart', async () => {
		expect(await place({ blank: true })).toBe('blank');
		expect(await place({})).toBe('noCode');
		expect(await place({ error: 'broken picture' })).toBe('pageUnreadable');
	});

	test('gives a page without a code of ours to whom the file was said to be of', async () => {
		for (const page of [{}, { codes: ['nothing'] }, { error: 'broken picture' }]) {
			expect(await place({ ...page, owner: 'ada' })).toMatchObject({
				userId: 'ada',
				code: null,
				readings: null
			});
		}
		expect(await place({ codes: ['bob'], owner: 'ada' })).toMatchObject({ userId: 'bob' });
		expect(await place({ codes: ['elsewhere'], owner: 'ada' })).toBe('otherCode');
		expect(await place({ blank: true, owner: 'ada' })).toBe('blank');
	});
});

test('a person’s pages together, and those whose fields were not readable', () => {
	const page = { code: 'ada', fields: [] };
	const person = {
		userId: 'ada',
		conferenceId: CONFERENCE,
		pages: [
			{ ...page, page: 1, readings: [signed] },
			{ ...page, page: 4, readings: null },
			{ ...page, page: 5, code: null, readings: null }
		]
	};
	expect(readingsOf(person)).toEqual([signed]);
	expect(unreadableOf(person)).toEqual([4]);
});

describe('checkPageCode', () => {
	const valid = (claims: SignedCodeClaims): SignedCodeCheck => ({ valid: true, claims, code: 'C' });
	const found = sheetPage({ userId: 'ada' });

	test('looks up the page a genuine sheet code names, and nothing else', async () => {
		const asked: unknown[] = [];
		const findPage = async (page: unknown) => {
			asked.push(page);
			return found;
		};
		const print = valid({ kind: 'print', sheetId: 's', document: 2 });
		expect(await checkPageCode({ text: 'x', verify: async () => print, findPage })).toEqual({
			valid: true,
			code: 'C',
			page: found
		});
		expect(asked).toEqual([{ code: 'C', sheetId: 's', document: 2 }]);

		const live = valid({ kind: 'live', userId: 'u', conferenceId: 'c', issuedAt: 0, expiresAt: 1 });
		expect(await checkPageCode({ text: 'x', verify: async () => live, findPage })).toEqual({
			valid: true,
			code: 'C',
			page: null
		});
		const forged: SignedCodeCheck = { valid: false, reason: 'forged' };
		expect(await checkPageCode({ text: 'x', verify: async () => forged, findPage })).toEqual({
			valid: false
		});
		expect(asked).toHaveLength(1);
	});
});
