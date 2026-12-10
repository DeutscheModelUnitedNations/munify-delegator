import type { GroupCount } from '#lib/dataGrid/grouping';
import type { GridPage } from './dataSource';

/**
 * Calls a source's page reader, answering an empty page while there is none to call or it answers
 * none. Svelte's async mode can run a grid's template getters before (or while a pending batch
 * re-runs) the awaited `$derived` holding the reader has a value (#776, #777): the grid shows no
 * rows for that moment instead of crashing.
 */
export function readPage<Row>(read: (() => GridPage<Row> | undefined) | undefined): GridPage<Row> {
	const page = typeof read === 'function' ? read() : undefined;
	if (!page || !Array.isArray(page.rows)) return { rows: [], total: 0 };
	return { rows: page.rows, total: Number.isFinite(page.total) ? page.total : page.rows.length };
}

/** Calls a source's groups reader, answering no groups while there is none (see `readPage`). */
export function readGroups(read: (() => GroupCount[] | undefined) | undefined): GroupCount[] {
	const groups = typeof read === 'function' ? read() : undefined;
	return Array.isArray(groups) ? groups : [];
}
