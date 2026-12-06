import { describe, expect, it, vi } from 'vitest';
import { GraphQLError } from 'graphql';

vi.mock('#api/db/db', () => ({ db: {}, schema: {} }));
vi.mock('#api/pubsub', () => ({ guardianSheetPubsub: {}, guardianSheetReadingPubsub: {} }));
vi.mock('../signedCode/signingKeys', () => ({ signCode: vi.fn() }));
vi.mock('../storedFile/storedFileService', () => ({ storeGeneratedFile: vi.fn() }));

const { assertDocumentsResettable, assertSheetIssuable } = await import('./guardianSheetService');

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
