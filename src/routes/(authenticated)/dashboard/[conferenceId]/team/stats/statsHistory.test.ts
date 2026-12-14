import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	MAX_ENTRIES_PER_CONFERENCE,
	comparableRoleBased,
	compactStatsHistory,
	loadStatsHistory,
	saveStatsHistory
} from './statsHistory';
import type { StatsTypeHistoryEntry } from './stats.svelte';

const entry: StatsTypeHistoryEntry = {
	timestamp: '2026-11-01',
	conferenceId: 'conference-1',
	stats: {
		registered: {
			total: 3,
			applied: 2,
			notApplied: 1,
			supervisors: 0,
			singleParticipants: { byRole: [] }
		}
	}
};

afterEach(() => {
	vi.restoreAllMocks();
	localStorage.clear();
});

describe('statsHistory', () => {
	it('reads back what it stored', () => {
		saveStatsHistory([entry]);
		expect(loadStatsHistory()).toEqual([entry]);
	});

	it('starts empty without a stored history', () => {
		expect(loadStatsHistory()).toEqual([]);
	});

	it('reads an unreadable or foreign value as empty', () => {
		localStorage.setItem('statsHistory', '{not json');
		expect(loadStatsHistory()).toEqual([]);
		localStorage.setItem('statsHistory', '{"a":1}');
		expect(loadStatsHistory()).toEqual([]);
	});

	it('does not throw when storage is full', () => {
		vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
			throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
		});
		expect(() => saveStatsHistory([entry])).not.toThrow();
	});

	it('does not throw when storage is blocked', () => {
		vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
			throw new DOMException('The operation is insecure.', 'SecurityError');
		});
		expect(loadStatsHistory()).toEqual([]);
	});

	it('stores only the compared figures of older, complete snapshots', () => {
		const complete = {
			...entry,
			stats: {
				...entry.stats,
				registered: { ...entry.stats.registered, byAge: [1, 2, 3] },
				addresses: [{ country: 'DEU', zipPrefix: '101', count: 4 }],
				paperStats: {
					total: 2,
					withReviews: 1,
					withoutReviews: 1,
					byStatus: { accepted: 1, draft: 1 }
				}
			}
		};
		saveStatsHistory([complete]);
		expect(loadStatsHistory()).toEqual([
			{
				...entry,
				stats: {
					registered: entry.stats.registered,
					paperStats: { total: 2, withReviews: 1, withoutReviews: 1, byStatus: { accepted: 1 } }
				}
			}
		]);
	});

	it('keeps role counts only from snapshots that counted applied registrations only', () => {
		const roleBased = {
			delegationMembersWithRole: 1,
			delegationMembersWithoutRole: 2,
			singleParticipantsWithRole: 3,
			singleParticipantsWithoutRole: 4
		};
		const older = { ...entry, stats: { ...entry.stats, roleBased } };
		const newer = {
			...entry,
			timestamp: '2026-11-02',
			stats: { ...entry.stats, roleBased, roleBasedAppliedOnly: true }
		};
		saveStatsHistory([newer, older]);
		const [newerStored, olderStored] = loadStatsHistory();
		expect(newerStored.stats.roleBased).toEqual(roleBased);
		expect(olderStored.stats.roleBased).toBeUndefined();
		expect(comparableRoleBased(newer.stats)).toEqual(roleBased);
		expect(comparableRoleBased(older.stats)).toBeUndefined();
		expect(comparableRoleBased(undefined)).toBeUndefined();
	});

	it('keeps the newest snapshots of each conference and drops unusable entries', () => {
		const days = (conferenceId: string, count: number) =>
			Array.from({ length: count }, (_, day) => ({
				...entry,
				conferenceId,
				timestamp: `2026-01-${String(day + 1).padStart(2, '0')}`
			}));
		const history = [...days('a', 5), ...days('b', 2), { timestamp: '2026-01-09' }];
		// Storage may hold anything, a broken entry included
		localStorage.setItem('statsHistory', JSON.stringify(history));
		const kept = compactStatsHistory({ history: loadStatsHistory(), perConference: 3 });
		expect(kept.map((x) => `${x.conferenceId} ${x.timestamp}`)).toEqual([
			'a 2026-01-03',
			'a 2026-01-04',
			'a 2026-01-05',
			'b 2026-01-01',
			'b 2026-01-02'
		]);
	});

	it('gives up the oldest snapshots, half at a time, until they fit', () => {
		const history = Array.from({ length: MAX_ENTRIES_PER_CONFERENCE + 10 }, (_, day) => ({
			...entry,
			timestamp: `2026-${String(day).padStart(4, '0')}`
		}));
		const setItem = Storage.prototype.setItem;
		vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
			this: Storage,
			key: string,
			value: string
		) {
			if (value.length > 20_000)
				throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
			setItem.call(this, key, value);
		});
		saveStatsHistory(history);
		const stored = loadStatsHistory();
		expect(stored.length).toBeGreaterThan(0);
		expect(stored.length).toBeLessThan(MAX_ENTRIES_PER_CONFERENCE);
		const timestamps = stored.map((x) => x.timestamp);
		expect(timestamps).toContain(history.at(-1)?.timestamp);
		expect(timestamps).not.toContain(history[0]?.timestamp);
	});
});
