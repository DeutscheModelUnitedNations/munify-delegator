import type { PaperstatusEnum, PapertypeEnum } from '#lib/api/rumbleClient/client';
import { m } from '#lib/paraglide/messages';
import { getLocale } from '#lib/paraglide/runtime';
import { translatePaperStatus, translatePaperType } from '#lib/utils/enumTranslations';

/** A paper a duplicate can name as the one that counts instead. */
export interface DuplicateCandidate {
	id: string;
	label: string;
}

interface DelegationPaper {
	id: string;
	type: PapertypeEnum;
	status: PaperstatusEnum;
	agendaItem: { title: string } | null;
	firstSubmittedAt: Date | string | null;
	versions: { version: number }[];
}

/**
 * The delegation's other papers a duplicate can point to, newest version count first: not the
 * paper itself, nor drafts or papers sent back themselves, which the authors may not be able to open.
 */
export function duplicateCandidates({
	paperId,
	papers
}: {
	paperId: string;
	papers: readonly DelegationPaper[];
}): DuplicateCandidate[] {
	return papers
		.filter(
			(paper) => paper.id !== paperId && paper.status !== 'DRAFT' && paper.status !== 'NOT_REVIEWED'
		)
		.map((paper) => ({
			id: paper.id,
			label: m.noReviewDuplicateOption({
				type: translatePaperType(paper.type),
				item: paper.agendaItem?.title ?? '–',
				status: translatePaperStatus(paper.status),
				version: Math.max(0, ...paper.versions.map((version) => version.version)),
				submitted: paper.firstSubmittedAt
					? new Date(paper.firstSubmittedAt).toLocaleString(getLocale(), {
							dateStyle: 'medium',
							timeStyle: 'short'
						})
					: '–'
			})
		}));
}

/**
 * The editor's reason with its duplicate cleared when that paper no longer qualifies (handed back
 * as a draft, sent back without a review): the same object while it still does, so nothing is
 * saved needlessly. The reason and the text stay; sending needs a new duplicate.
 */
export function keptDuplicate<N extends { duplicateOfPaperId: string | null }>({
	noReview,
	candidates
}: {
	noReview: N;
	candidates: DuplicateCandidate[];
}): N {
	const id = noReview.duplicateOfPaperId;
	if (id === null || candidates.some((candidate) => candidate.id === id)) return noReview;
	return { ...noReview, duplicateOfPaperId: null };
}
