import type { HistoryStats, StatsTypeHistoryEntry } from './stats.svelte';

const STORAGE_KEY = 'statsHistory';

/** Snapshots kept per conference: a year of daily visits is more than any comparison needs. */
export const MAX_ENTRIES_PER_CONFERENCE = 366;

/**
 * The snapshots kept in this browser. Storage that is blocked or holds something unreadable reads
 * as an empty history, so the comparison starts over instead of taking the page down.
 */
export function loadStatsHistory(): StatsTypeHistoryEntry[] {
	try {
		const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
		return Array.isArray(parsed) ? parsed : [];
	} catch {
		return [];
	}
}

/**
 * Only the figures the widgets compare. Older entries hold the complete statistics object of
 * their day (addresses, ages, …), which is what filled the storage.
 */
function compactStats(stats: HistoryStats): HistoryStats {
	const { registered, roleBased, paperStats } = stats;
	return {
		registered: {
			total: registered.total,
			applied: registered.applied,
			notApplied: registered.notApplied,
			supervisors: registered.supervisors,
			singleParticipants: {
				byRole: (registered.singleParticipants?.byRole ?? []).map((role) => ({
					total: role.total,
					applied: role.applied,
					notApplied: role.notApplied
				}))
			}
		},
		...(roleBased &&
			stats.roleBasedAppliedOnly && {
				roleBasedAppliedOnly: true,
				roleBased: {
					delegationMembersWithRole: roleBased.delegationMembersWithRole,
					delegationMembersWithoutRole: roleBased.delegationMembersWithoutRole,
					singleParticipantsWithRole: roleBased.singleParticipantsWithRole,
					singleParticipantsWithoutRole: roleBased.singleParticipantsWithoutRole
				}
			}),
		...(paperStats && {
			paperStats: {
				total: paperStats.total,
				withReviews: paperStats.withReviews,
				withoutReviews: paperStats.withoutReviews,
				byStatus: { accepted: paperStats.byStatus?.accepted ?? 0 }
			}
		})
	};
}

/** The role counts of a snapshot, when they can be compared with today's. */
export function comparableRoleBased(stats: HistoryStats | undefined) {
	return stats?.roleBasedAppliedOnly ? stats.roleBased : undefined;
}

/**
 * What is worth storing: entries that still carry figures, reduced to the compared ones, the
 * newest `perConference` of each conference, in the order given.
 */
export function compactStatsHistory({
	history,
	perConference = MAX_ENTRIES_PER_CONFERENCE
}: {
	history: StatsTypeHistoryEntry[];
	perConference?: number;
}): StatsTypeHistoryEntry[] {
	const usable = history.filter((entry) => entry?.stats?.registered);
	const kept = new Set<StatsTypeHistoryEntry>();
	for (const conferenceId of new Set(usable.map((entry) => entry.conferenceId))) {
		usable
			.filter((entry) => entry.conferenceId === conferenceId)
			.toSorted((a, b) => b.timestamp.localeCompare(a.timestamp))
			.slice(0, perConference)
			.forEach((entry) => kept.add(entry));
	}
	return usable
		.filter((entry) => kept.has(entry))
		.map((entry) => ({
			timestamp: entry.timestamp,
			conferenceId: entry.conferenceId,
			stats: compactStats(entry.stats)
		}));
}

function trySave(history: StatsTypeHistoryEntry[]) {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
		return true;
	} catch {
		return false;
	}
}

/**
 * Stores the snapshots, compacted. When the storage is still full, the oldest snapshots of every
 * conference give way, half at a time; when it is blocked, they just stay in memory.
 */
export function saveStatsHistory(history: StatsTypeHistoryEntry[]) {
	let perConference = MAX_ENTRIES_PER_CONFERENCE;
	while (perConference >= 1) {
		if (trySave(compactStatsHistory({ history, perConference }))) return;
		perConference = Math.floor(perConference / 2);
	}
	// Storage full of other things or blocked: this visit still compares against what was read
}
