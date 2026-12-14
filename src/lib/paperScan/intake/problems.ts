import { m } from '#lib/paraglide/messages';

/** Why a page, or the whole file, came to nothing, or not to all it could. */
export type ScanProblemReason =
	| 'noCode'
	| 'pageNoCode'
	| 'otherCode'
	| 'otherPerson'
	| 'notRegistered'
	| 'pageUnreadable'
	| 'unreadable'
	| 'differs'
	| 'fileUnreadable'
	| 'fileTypeUnknown'
	| 'fileTooLarge'
	| 'failed';

/** One thing a delivery's owner is told about. */
export interface ScanProblem {
	file: string;
	/** From 1; empty for the whole file. */
	pages: number[];
	reason: ScanProblemReason;
	/** The conference its pages are of, where that is known. */
	conferenceId?: string;
}

/** What became of a page as far as it is told. */
export interface PageResult {
	page: number;
	problem?: Pick<ScanProblem, 'reason' | 'conferenceId'>;
	ignored?: 'blank' | 'noCode';
}

/**
 * What there is to tell of a file's pages: each problem once, with its pages. A page without a code is no
 * document and not told of, but a whole file of them is nobody's intention.
 */
export function problemsOfPages({
	file,
	pages
}: {
	file: string;
	pages: readonly PageResult[];
}): ScanProblem[] {
	const problems = new Map<string, ScanProblem>();
	for (const { page, problem } of pages.toSorted((a, b) => a.page - b.page)) {
		if (!problem) continue;
		const key = `${problem.reason}:${problem.conferenceId ?? ''}`;
		const told = problems.get(key) ?? { file, pages: [], ...problem };
		told.pages.push(page);
		problems.set(key, told);
	}
	const nothingFound = pages.every(({ ignored }) => ignored !== undefined);
	if (nothingFound && pages.some(({ ignored }) => ignored === 'noCode')) {
		return [{ file, pages: [], reason: 'noCode' }];
	}
	return [...problems.values()];
}

/** Why a delivered page went to its owner's queue (`unassignedScan`). */
export type UnassignedReason =
	'noCode' | 'otherCode' | 'notRegistered' | 'pageUnreadable' | 'failed';

const UNASSIGNED: ReadonlySet<ScanProblemReason> = new Set([
	'otherCode',
	'notRegistered',
	'pageUnreadable',
	'failed'
] satisfies UnassignedReason[]);

const isUnassigned = (reason: ScanProblemReason): reason is UnassignedReason =>
	UNASSIGNED.has(reason);

/**
 * Whether a delivered page goes to its owner's queue, and why: it came to nobody, though it is no empty
 * page. A page kept for somebody (also one whose fields were not readable) does not.
 */
export function unassignedReasonOf({
	problem,
	ignored
}: Omit<PageResult, 'page'>):
	(Pick<ScanProblem, 'conferenceId'> & { reason: UnassignedReason }) | undefined {
	if (ignored === 'noCode') return { reason: 'noCode' };
	if (!problem || !isUnassigned(problem.reason)) return undefined;
	return { reason: problem.reason, conferenceId: problem.conferenceId };
}

/** Whether pages a problem names are in the scanner owner's queue (as far as they could be stored). */
export const isQueuedProblem = ({ reason, pages }: Pick<ScanProblem, 'reason' | 'pages'>) =>
	pages.length > 0 && (reason === 'pageNoCode' || isUnassigned(reason));

const REASONS: Record<ScanProblemReason, () => string> = {
	noCode: () => m.scanProblemNoCode(),
	pageNoCode: () => m.scanProblemPageNoCode(),
	otherCode: () => m.scanProblemOtherCode(),
	otherPerson: () => m.scanProblemOtherPerson(),
	notRegistered: () => m.scanProblemNotRegistered(),
	pageUnreadable: () => m.scanProblemPageUnreadable(),
	unreadable: () => m.scanProblemUnreadable(),
	differs: () => m.scanProblemDiffers(),
	fileUnreadable: () => m.scanProblemFileUnreadable(),
	fileTypeUnknown: () => m.scanProblemFileType(),
	fileTooLarge: () => m.scanProblemFileTooLarge(),
	failed: () => m.scanProblemFailed()
};

/** Page numbers as told: runs of them together, no more than say something. */
const MAX_RUNS = 30;
export function pageRuns(pages: readonly number[]) {
	const runs: { first: number; last: number }[] = [];
	for (const page of pages) {
		const run = runs.at(-1);
		if (run && run.last + 1 === page) run.last = page;
		else runs.push({ first: page, last: page });
	}
	const told = runs.slice(0, MAX_RUNS).map(({ first, last }) => {
		if (first === last) return `${first}`;
		return last === first + 1 ? `${first}, ${last}` : `${first}–${last}`;
	});
	return [...told, ...(runs.length > MAX_RUNS ? ['…'] : [])].join(', ');
}

/** What a person is told of a problem, in the locale it is asked in. */
export function describeScanProblem({ file, pages, reason }: ScanProblem) {
	const where = pages.length === 0 ? file : m.scanProblemPages({ file, pages: pageRuns(pages) });
	return `${where}: ${REASONS[reason]()}`;
}
