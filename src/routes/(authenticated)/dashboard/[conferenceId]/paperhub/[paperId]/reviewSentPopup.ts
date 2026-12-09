/**
 * The popup that opens once a review went out: the found piece (with the way on to the next
 * paper, if one waits), else the question whether to go on to the next paper, else none. The
 * inline way on (`ReviewSentNotice`) shows either way.
 */
export function reviewSentPopup({
	pieceFound,
	nextPaperId
}: {
	pieceFound: boolean;
	nextPaperId: string | null;
}): 'piece' | 'nextPaper' | null {
	if (pieceFound) return 'piece';
	if (nextPaperId !== null) return 'nextPaper';
	return null;
}
