import { describe, expect, it, vi } from 'vitest';
import { GraphQLError } from 'graphql';

vi.mock('#api/db/db', () => ({ db: {}, schema: {} }));
vi.mock('#api/pubsub', () => ({ guardianSheetPubsub: {}, guardianSheetReadingPubsub: {} }));
vi.mock('../signedCode/signingKeys', () => ({ signCode: vi.fn() }));
vi.mock('../storedFile/storedFileService', () => ({ storeGeneratedFile: vi.fn() }));

const { assertDocumentsResettable, assertSheetIssuable, guardianDocumentsWaiting } =
	await import('./guardianSheetService');

const codeOf = (run: () => void) => {
	try {
		run();
		return undefined;
	} catch (error) {
		return error instanceof GraphQLError ? error.extensions.code : 'not an api error';
	}
};

describe('assertSheetIssuable', () => {
	it('issues a sheet to a minor who signed everything asking for guardians', () => {
		expect(codeOf(() => assertSheetIssuable({ minor: true, open: 0, signed: 2 }))).toBeUndefined();
	});

	it('refuses adults, open documents and nothing signed', () => {
		expect(codeOf(() => assertSheetIssuable({ minor: false, open: 0, signed: 2 }))).toBe(
			'INVALID_INPUT'
		);
		expect(codeOf(() => assertSheetIssuable({ minor: true, open: 1, signed: 2 }))).toBe('CONFLICT');
		expect(codeOf(() => assertSheetIssuable({ minor: true, open: 0, signed: 0 }))).toBe('CONFLICT');
	});
});

describe('assertDocumentsResettable', () => {
	it('resets documents until the person downloaded their sheet', () => {
		expect(codeOf(() => assertDocumentsResettable({ downloaded: false }))).toBeUndefined();
		expect(codeOf(() => assertDocumentsResettable({ downloaded: true }))).toBe('CONFLICT');
	});
});

describe('guardianDocumentsWaiting', () => {
	const document = (id: string, conditionFacts: string[] | null = null) => ({
		id,
		kind: 'SIGNED' as const,
		audience: ['DELEGATE' as const, 'SINGLE' as const, 'SUPERVISOR' as const],
		conditionFacts
	});
	const documents = [
		document('contract'),
		// shows only for single participants, or only for adults: never asks a minor delegate
		document('singles', ['SINGLE:true', 'SINGLE:false']),
		document('adults', ['DELEGATE:false', 'SINGLE:false', 'SUPERVISOR:false'])
	];

	it('waits only for what the person is asked and has not signed', () => {
		const waiting = (signed: string[]) =>
			guardianDocumentsWaiting({
				documents,
				participation: 'DELEGATE',
				minor: true,
				signed: new Set(signed)
			}).map(({ id }) => id);
		expect(waiting([])).toEqual(['contract']);
		expect(waiting(['contract'])).toEqual([]);
	});
});
