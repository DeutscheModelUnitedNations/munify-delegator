import { describe, expect, test } from 'vitest';
import {
	dayNumber,
	dayOfNumber,
	letterKindClaim,
	letterKindOf,
	MAX_LETTER_PEOPLE,
	readLetterClaim
} from './invitationLetterClaim';

const claim = { t: 'MUNBW 2027', s: 1, e: 2, r: 'Maria Kowalska', g: 'Felix Beispiel' };
const payload = (people: unknown) =>
	new Map<unknown, unknown>([...Object.entries(claim), ['p', people]]);

describe('readLetterClaim', () => {
	test('reads names with and without a birthday', () => {
		expect(readLetterClaim(payload([['Ada', 3], ['Grace']]))).toEqual({
			...claim,
			p: [['Ada', 3], ['Grace']]
		});
	});

	test('refuses people that are no name with a whole day', () => {
		for (const people of [[['Ada', 1.5]], [['Ada', 1, 2]], [[42]], ['Ada'], 'Ada']) {
			expect(readLetterClaim(payload(people))).toBeNull();
		}
	});

	test('refuses more people than a letter names, and a letter without its signer', () => {
		const many = Array.from({ length: MAX_LETTER_PEOPLE + 1 }, () => ['Ada']);
		expect(readLetterClaim(payload(many))).toBeNull();
		const unsigned = payload([]);
		unsigned.delete('g');
		expect(readLetterClaim(unsigned)).toBeNull();
	});
});

describe('day numbers', () => {
	test('a calendar day survives the round trip', () => {
		const day = new Date(Date.UTC(2009, 2, 14));
		expect(dayOfNumber(dayNumber(day))).toEqual(day);
	});
});

describe('letter kinds', () => {
	test('every kind survives the round trip, an invitation without a claim of its own', () => {
		for (const kind of ['INVITATION', 'REGISTRATION_CONFIRMATION', 'EXEMPTION_REQUEST'] as const) {
			const read = readLetterClaim(
				new Map<unknown, unknown>([
					...Object.entries({ ...claim, p: [], ...letterKindClaim(kind) })
				])
			);
			expect(read && letterKindOf(read)).toBe(kind);
		}
		expect(letterKindClaim('INVITATION')).toEqual({});
	});

	test('an unknown kind is no letter we wrote', () => {
		expect(letterKindOf({ ...claim, p: [], d: 'z' })).toBeUndefined();
		expect(readLetterClaim(payloadWith({ d: 7 }))).toBeNull();
	});
});

const payloadWith = (extra: Record<string, unknown>) =>
	new Map<unknown, unknown>([...Object.entries({ ...claim, p: [], ...extra })]);
