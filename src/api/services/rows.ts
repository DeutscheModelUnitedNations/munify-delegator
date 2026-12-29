import { apiError } from './errors';
import { m } from '#lib/paraglide/messages';

/** The row a `findFirst` found; NOT_FOUND without one. */
export function assertFindFirstExists<T>(row: T | undefined): T {
	if (!row) throw apiError({ code: 'NOT_FOUND', message: m.rowNotFound() });
	return row;
}

/** The first row of a statement's `returning`; NOT_FOUND without one. */
export function assertFirstEntryExists<T>(rows: readonly T[]): T {
	return assertFindFirstExists(rows[0]);
}
