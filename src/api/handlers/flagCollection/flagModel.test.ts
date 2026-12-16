import { describe, expect, test } from 'vitest';
import {
	compareFlagsByProgress,
	newlyFoundPiece,
	nationPieces,
	nsaPieces,
	pieceLabel,
	progressOf,
	type FlagModelPaper
} from './flagModel';

const agendaItems = ['a1', 'a2', 'a3'].map((id) => ({
	agendaItemId: id,
	agendaItemTitle: `Item ${id}`,
	committeeAbbreviation: 'GA'
}));

let nextTime = 1;
function paper(overrides: Partial<FlagModelPaper> & { id: string }): FlagModelPaper {
	return {
		type: 'POSITION_PAPER',
		status: 'SUBMITTED',
		agendaItemId: null,
		firstReviewedAt: null,
		...overrides
	};
}
const reviewed = () => new Date(nextTime++ * 1000);

/** Reviews `id` in `papers`, returning the papers after the review. */
function review(papers: FlagModelPaper[], id: string) {
	return papers.map((p) =>
		p.id === id
			? { ...p, status: 'ACCEPTED' as const, firstReviewedAt: p.firstReviewedAt ?? reviewed() }
			: p
	);
}

const nation = (papers: FlagModelPaper[]) =>
	nationPieces({ alpha3Code: 'deu', agendaItems, papers });

describe('nationPieces', () => {
	test('counts found agenda items, not reviewed papers (#555)', () => {
		let papers = [
			paper({ id: 'pp1', agendaItemId: 'a1' }),
			paper({ id: 'wp1', type: 'WORKING_PAPER', agendaItemId: 'a1' }),
			paper({ id: 'pp2', agendaItemId: 'a2' })
		];
		const steps: [string, number, boolean, boolean][] = [
			['pp1', 1, false, true],
			['wp1', 1, false, false],
			['pp2', 2, false, true]
		];
		for (const [id, foundCount, isComplete, foundNew] of steps) {
			const before = nation(papers);
			papers = review(papers, id);
			const after = nation(papers);
			expect(progressOf(after)).toMatchObject({
				foundPieces: foundCount,
				totalPieces: 3,
				isComplete
			});
			expect(Boolean(newlyFoundPiece({ before, after }))).toBe(foundNew);
		}
	});

	test('a paper on an agenda item outside the committees belongs to no piece (#555)', () => {
		const before = nation([paper({ id: 'p', agendaItemId: 'elsewhere' })]);
		const after = nation(review([paper({ id: 'p', agendaItemId: 'elsewhere' })], 'p'));
		expect(newlyFoundPiece({ before, after })).toBeUndefined();
		expect(progressOf(after).foundPieces).toBe(0);
	});

	test('a reviewed paper set back to draft no longer counts (#557)', () => {
		let papers = review([paper({ id: 'pp', agendaItemId: 'a1' })], 'pp');
		papers = papers.map((p) => ({ ...p, status: 'DRAFT' as const }));
		expect(nation(papers)[0].state).toBe('LOCKED');

		papers = [...papers, paper({ id: 'wp', type: 'WORKING_PAPER', agendaItemId: 'a1' })];
		const before = nation(papers);
		expect(before[0].state).toBe('UNLOCKED');
		const after = nation(review(papers, 'wp'));
		expect(newlyFoundPiece({ before, after })?.agendaItemId).toBe('a1');
	});

	test('names the piece by committee and agenda item', () => {
		expect(pieceLabel(nation([])[1])).toBe('GA: Item a2');
	});
});

describe('nsaPieces', () => {
	const nsa = (papers: FlagModelPaper[]) => nsaPieces({ nsaId: 'n', papers });

	test('the introduction piece needs an introduction paper (#556)', () => {
		const pieces = nsa(review([paper({ id: 'pp1' })], 'pp1'));
		expect(pieces.map((piece) => piece.state)).toEqual(['LOCKED', 'FOUND', 'LOCKED']);
	});

	test('only position papers: two pieces, the third paper finds nothing (#556)', () => {
		let papers = ['pp1', 'pp2', 'pp3'].map((id) => paper({ id }));
		const found: boolean[] = [];
		for (const id of ['pp1', 'pp2', 'pp3']) {
			const before = nsa(papers);
			papers = review(papers, id);
			found.push(Boolean(newlyFoundPiece({ before, after: nsa(papers) })));
		}
		expect(found).toEqual([true, true, false]);
		expect(progressOf(nsa(papers))).toMatchObject({ foundPieces: 2, isComplete: false });

		papers = [...papers, paper({ id: 'intro', type: 'INTRODUCTION_PAPER' })];
		const before = nsa(papers);
		const after = nsa(review(papers, 'intro'));
		expect(newlyFoundPiece({ before, after })?.id).toBe('nsa:n:0');
		expect(progressOf(after)).toMatchObject({ foundPieces: 3, isComplete: true });
	});

	test('piece names do not depend on the order of reviews (#556)', () => {
		const names = nsa([]).map(pieceLabel);
		const papers = review(
			review([paper({ id: 'pp' }), paper({ id: 'intro', type: 'INTRODUCTION_PAPER' })], 'pp'),
			'intro'
		);
		expect(nsa(papers).map(pieceLabel)).toEqual(names);
	});

	test('drafts do not count', () => {
		expect(
			nsa([paper({ id: 'p', status: 'DRAFT' })]).every((piece) => piece.state === 'LOCKED')
		).toBe(true);
	});

	test('papers sent back without a review do not count', () => {
		const sentBack = paper({ id: 'p', status: 'NOT_REVIEWED', firstReviewedAt: reviewed() });
		expect(nsa([sentBack]).every((piece) => piece.state === 'LOCKED')).toBe(true);
	});
});

describe('progressOf', () => {
	test('a flag without pieces is not complete', () => {
		expect(progressOf([]).isComplete).toBe(false);
	});
});

describe('compareFlagsByProgress', () => {
	test('most complete first, then most found, then by name (#559)', () => {
		const flags = [
			{ name: 'nation 4/9', foundPieces: 4, totalPieces: 9 },
			{ name: 'nsa 3/3', foundPieces: 3, totalPieces: 3 },
			{ name: 'nation 2/6', foundPieces: 2, totalPieces: 6 },
			{ name: 'nation 1/1', foundPieces: 1, totalPieces: 1 },
			{ name: 'b 1/3', foundPieces: 1, totalPieces: 3 },
			{ name: 'a 1/3', foundPieces: 1, totalPieces: 3 },
			{ name: 'empty', foundPieces: 0, totalPieces: 0 }
		];
		expect([...flags].sort(compareFlagsByProgress).map((flag) => flag.name)).toEqual([
			'nsa 3/3',
			'nation 1/1',
			'nation 4/9',
			'nation 2/6',
			'a 1/3',
			'b 1/3',
			'empty'
		]);
	});
});
