import { describe, expect, test } from 'vitest';
import { reviewSentPopup } from './reviewSentPopup';

describe('reviewSentPopup', () => {
	test('a found piece shows its popup, with or without a next paper', () => {
		expect(reviewSentPopup({ pieceFound: true, nextPaperId: 'p2' })).toBe('piece');
		expect(reviewSentPopup({ pieceFound: true, nextPaperId: null })).toBe('piece');
	});

	test('without a piece, a waiting paper is offered in its own popup', () => {
		expect(reviewSentPopup({ pieceFound: false, nextPaperId: 'p2' })).toBe('nextPaper');
	});

	test('without a piece and without a next paper, no popup opens', () => {
		expect(reviewSentPopup({ pieceFound: false, nextPaperId: null })).toBeNull();
	});
});
