import type { DocumentStatus } from '#lib/documents/status';

/**
 * How far the people asked are with each published document (`docs/plans/digital-documents.md`):
 * a count per status and the valid signatures per day, the last six weeks.
 */

const DAY = 86_400_000;
export const DOCUMENT_TIMELINE_DAYS = 42;

type Counts = Record<Exclude<DocumentStatus, 'NOT_REQUIRED'>, number>;

const emptyCounts = (): Counts => ({
	OPEN: 0,
	IN_PROGRESS: 0,
	RESIGN: 0,
	AWAITING_GUARDIAN: 0,
	IN_REVIEW: 0,
	PROBLEM: 0,
	COMPLETE: 0
});

const utcDay = (date: Date) =>
	new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));

export function documentStatsOf({
	documents,
	entries,
	signedAt,
	now
}: {
	documents: readonly { id: string; title: string }[];
	entries: readonly { documentId: string; status: DocumentStatus }[];
	/** When each valid signature was made, by document. */
	signedAt: readonly { documentId: string; signedAt: Date }[];
	now: Date;
}) {
	const today = utcDay(now);
	const days = Array.from(
		{ length: DOCUMENT_TIMELINE_DAYS },
		(_, index) => new Date(today.getTime() - (DOCUMENT_TIMELINE_DAYS - 1 - index) * DAY)
	);
	return documents.map((document) => {
		const counts = emptyCounts();
		for (const entry of entries)
			if (entry.documentId === document.id && entry.status !== 'NOT_REQUIRED')
				counts[entry.status]++;
		const perDay = new Map<number, number>();
		for (const signature of signedAt) {
			if (signature.documentId !== document.id) continue;
			const day = utcDay(signature.signedAt).getTime();
			perDay.set(day, (perDay.get(day) ?? 0) + 1);
		}
		const asked = Object.values(counts).reduce((total, count) => total + count, 0);
		return {
			documentId: document.id,
			title: document.title,
			asked,
			open: counts.OPEN,
			inProgress: counts.IN_PROGRESS,
			resign: counts.RESIGN,
			awaitingGuardian: counts.AWAITING_GUARDIAN,
			inReview: counts.IN_REVIEW,
			problem: counts.PROBLEM,
			complete: counts.COMPLETE,
			timeline: days.map((date) => ({ date, signed: perDay.get(date.getTime()) ?? 0 }))
		};
	});
}
