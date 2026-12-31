import { client, type PaperTypeEnum } from '#lib/api/rumbleClient/client';

/**
 * What makes a paper the one an author is about to write again: their own, for the same
 * delegation, of the same type, on the same agenda item (introduction papers: without one). Any
 * status counts but "no review": a paper sent back that way (often filed under the wrong agenda
 * item or type) is not one to warn about when it is written again in the right place. Only their
 * own papers: delegates do not write a paper together.
 */
export interface ExistingPaperKey {
	/** The author: the caller. */
	userId: string;
	delegationId: string;
	type: PaperTypeEnum;
	/** The chosen agenda item; empty while none is picked. Ignored for introduction papers. */
	agendaItemId?: string | null;
}

/**
 * The `papers` filter for an existing paper under that key, or undefined while the agenda item
 * the paper is about is not picked yet (nothing to compare with then).
 */
export function existingPaperWhere({ userId, delegationId, type, agendaItemId }: ExistingPaperKey) {
	const own = {
		delegationId: { eq: delegationId },
		author: { id: { eq: userId } },
		type: { eq: type },
		NOT: { status: { eq: 'NOT_REVIEWED' as const } }
	};
	if (type === 'INTRODUCTION_PAPER') return { ...own, agendaItemId: { isNull: true } };
	if (!agendaItemId) return undefined;
	return { ...own, agendaItemId: { eq: agendaItemId } };
}

/**
 * The author's newest paper under that key, read when they save a new one, so the save can stop
 * and warn before a second paper is created; undefined when there is none.
 */
export async function findExistingPaper(key: ExistingPaperKey) {
	const where = existingPaperWhere(key);
	if (!where) return undefined;
	const papers = await client.query.papers({
		__args: { where, orderBy: { updatedAt: 'desc' }, limit: 1 },
		agendaItem: { title: true, committee: { abbreviation: true } }
	});
	return papers.at(0);
}

/** The paper `findExistingPaper` found. */
export type ExistingPaper = NonNullable<Awaited<ReturnType<typeof findExistingPaper>>>;
