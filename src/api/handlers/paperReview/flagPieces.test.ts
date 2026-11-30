import { describe, expect, test, vi } from 'vitest';
import type { FlagProgress } from '#api/handlers/flagCollection/flagCollectionService';

vi.mock('#api/db/db', () => ({ db: {} }));

const { unlockedPieceOf } = await import('./flagPieces');

function flag(states: FlagProgress['pieces'][number]['state'][]): FlagProgress {
	const pieces = states.map((state, index) => ({
		id: `deu:a${index}`,
		agendaItemId: `a${index}`,
		agendaItemTitle: `Item ${index}`,
		committeeAbbreviation: 'GA',
		state
	}));
	const foundPieces = states.filter((state) => state === 'FOUND').length;
	return {
		id: 'deu',
		type: 'NATION',
		alpha2Code: 'de',
		alpha3Code: 'deu',
		name: 'deu',
		abbreviation: null,
		icon: null,
		totalPieces: pieces.length,
		foundPieces,
		unlockedPieces: states.filter((state) => state === 'UNLOCKED').length,
		pieces,
		isComplete: foundPieces === pieces.length
	};
}

describe('unlockedPieceOf', () => {
	test('reports the piece that turned found, with the progress after the review', () => {
		const result = unlockedPieceOf({
			before: flag(['FOUND', 'UNLOCKED']),
			after: flag(['FOUND', 'FOUND'])
		});
		expect(result).toMatchObject({
			flagId: 'deu',
			pieceName: 'GA: Item 1',
			foundCount: 2,
			totalCount: 2,
			isComplete: true
		});
	});

	test('reports nothing when no piece changed, or the role has no flag', () => {
		expect(unlockedPieceOf({ before: flag(['FOUND']), after: flag(['FOUND']) })).toBeNull();
		expect(unlockedPieceOf({ before: null, after: null })).toBeNull();
	});
});
