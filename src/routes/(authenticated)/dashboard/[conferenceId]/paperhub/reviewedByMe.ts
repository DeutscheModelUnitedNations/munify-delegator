/**
 * "Papers I reviewed" in the paper hub's team view (`myReviewedPapers`): the papers the caller
 * reviewed, split into those waiting for a follow-up review and the others, in the API's order.
 */

interface Reviewed {
	paperId: string;
}

/**
 * The reviewed papers joined with the papers as loaded, split by whether they wait for a follow-up
 * review. A paper not (yet) loaded is left out.
 */
export function reviewedByMeRows<R extends Reviewed & { waitingSince: Date | string | null }, P>({
	reviewed,
	papers
}: {
	reviewed: readonly R[];
	papers: ReadonlyMap<string, P>;
}) {
	const rows = reviewed.flatMap((entry) => {
		const paper = papers.get(entry.paperId);
		return paper ? [{ ...entry, paper }] : [];
	});
	return {
		waiting: rows.filter((row) => row.waitingSince !== null),
		others: rows.filter((row) => row.waitingSince === null)
	};
}
