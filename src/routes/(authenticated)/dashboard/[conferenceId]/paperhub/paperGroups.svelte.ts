import { queryParameters } from 'sveltekit-search-params';

export interface Snapshot<T> {
	readonly value: T | undefined;
	readonly loading: boolean;
	readonly error: string | undefined;
}

/**
 * What `load` answers, loaded once rather than live: for the paper hub's large trees of papers,
 * which the views only need a snapshot of. Must be called during component initialisation; `load`
 * is re-run whenever what it reads (the conference id) changes.
 */
export function createSnapshot<T>(load: () => Promise<T>): Snapshot<T> {
	let value = $state<T>();
	// Loading from the start: the effect runs only after the first render, and a first render that
	// saw "not loading, nothing loaded" would show the note that there are no papers.
	let loading = $state(true);
	let error = $state<string>();

	$effect(() => {
		loading = true;
		error = undefined;
		void load()
			.then((loaded) => {
				value = loaded;
			})
			.catch((e: unknown) => {
				error = e instanceof Error ? e.message : String(e);
			})
			.finally(() => {
				loading = false;
			});
	});

	return {
		get value() {
			return value;
		},
		get loading() {
			return loading;
		},
		get error() {
			return error;
		}
	};
}

export interface PaperGroupsSnapshot<Grouped, Introduction> {
	readonly grouped: Grouped | undefined;
	readonly introduction: Introduction | undefined;
	readonly loading: boolean;
	readonly error: string | undefined;
}

/**
 * The papers of a paper hub view, grouped by committee and agenda item, plus the introduction
 * papers that have no agenda item, as a snapshot (`createSnapshot`).
 */
export function createPaperGroupsSnapshot<Grouped, Introduction>(
	load: () => Promise<[Grouped, Introduction]>
): PaperGroupsSnapshot<Grouped, Introduction> {
	const snapshot = createSnapshot(load);

	return {
		get grouped() {
			return snapshot.value?.[0];
		},
		get introduction() {
			return snapshot.value?.[1];
		},
		get loading() {
			return snapshot.loading;
		},
		get error() {
			return snapshot.error;
		}
	};
}

export type ExpandedPaperGroup = ReturnType<typeof createExpandedPaperGroup>;

/**
 * Which committee, and which of its agenda items, is expanded, kept in the URL so a reload or a
 * shared link opens the same group. At most one of each is open at a time. Must be called during
 * component initialisation.
 */
export function createExpandedPaperGroup() {
	const params = queryParameters({ committee: true, topic: true });

	return {
		get committee() {
			return params.committee;
		},

		get topic() {
			return params.topic;
		},

		toggleCommittee(committeeId: string) {
			params.committee = params.committee === committeeId ? null : committeeId;
			params.topic = null;
		},

		toggleAgendaItem(agendaItemId: string) {
			params.topic = params.topic === agendaItemId ? null : agendaItemId;
		}
	};
}
