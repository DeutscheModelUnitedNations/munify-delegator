/**
 * Whether a paper counts in the paper statistics (totals, progress, charts): one sent back without
 * a review (`NOT_REVIEWED`) is left out until it is handed in again, `docs/plans/paper-no-review.md`.
 */
export function countsInPaperStatistics(status: string) {
	return status !== 'NOT_REVIEWED';
}
