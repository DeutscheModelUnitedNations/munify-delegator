import type { CallerFacts } from './callerFacts';

/**
 * Where a request keeps what its rules know about the caller (`callerFacts`); the request context
 * carries one (`#api/context`). Kept apart from `callerFacts.ts`, which queries the database, so the
 * context does not import the database.
 */
export function createCallerFactsCache() {
	return {
		/** The load in flight or done, for whoever awaits the facts. */
		loading: undefined as Promise<CallerFacts> | undefined,
		/** Forgets the facts after a write, so whoever needs them next loads them again. */
		clear() {
			this.loading = undefined;
		}
	};
}
