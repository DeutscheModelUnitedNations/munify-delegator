<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { format } from 'date-fns';
	import { onMount } from 'svelte';
	import {
		getHistory,
		getSelectedHistory,
		setHistory,
		setSelectedHistory,
		statsQueryFilter,
		type HistoryStats
	} from '../stats.svelte';
	import { loadStatsHistory, saveStatsHistory } from '../statsHistory';

	let { conferenceId }: { conferenceId: string } = $props();

	// Today's snapshot: exactly the figures the widgets compare against a past day.
	const snapshot = $derived(
		await client.query.getConferenceStatistics({
			__args: { conferenceId, filter: statsQueryFilter() },
			registered: {
				total: true,
				applied: true,
				notApplied: true,
				supervisors: true,
				singleParticipants: {
					byRole: { total: true, applied: true, notApplied: true }
				}
			},
			roleBased: {
				delegationMembersWithRole: true,
				delegationMembersWithoutRole: true,
				singleParticipantsWithRole: true,
				singleParticipantsWithoutRole: true
			},
			paperStats: {
				total: true,
				withReviews: true,
				withoutReviews: true,
				byStatus: { accepted: true }
			}
		})
	);

	/** Field by field, so the stored entry is plain data rather than the client's proxy. */
	function toHistoryStats(): HistoryStats {
		const { registered, roleBased, paperStats } = snapshot;
		return {
			registered: {
				total: registered.total,
				applied: registered.applied,
				notApplied: registered.notApplied,
				supervisors: registered.supervisors,
				singleParticipants: {
					byRole: registered.singleParticipants.byRole.map((role) => ({
						total: role.total,
						applied: role.applied,
						notApplied: role.notApplied
					}))
				}
			},
			roleBasedAppliedOnly: true,
			roleBased: {
				delegationMembersWithRole: roleBased.delegationMembersWithRole,
				delegationMembersWithoutRole: roleBased.delegationMembersWithoutRole,
				singleParticipantsWithRole: roleBased.singleParticipantsWithRole,
				singleParticipantsWithoutRole: roleBased.singleParticipantsWithoutRole
			},
			paperStats: {
				total: paperStats.total,
				withReviews: paperStats.withReviews,
				withoutReviews: paperStats.withoutReviews,
				byStatus: { accepted: paperStats.byStatus.accepted }
			}
		};
	}

	onMount(() => {
		const today = format(Date.now(), 'yyyy-MM-dd');
		const history = loadStatsHistory();

		if (!history.find((x) => `${x.timestamp}_${x.conferenceId}` === `${today}_${conferenceId}`)) {
			history.unshift({ stats: toHistoryStats(), timestamp: today, conferenceId });
		}
		setHistory(history);

		saveStatsHistory(history);

		setHistory(history.filter((x) => x.conferenceId === conferenceId));
		setSelectedHistory(history.find((x) => x.timestamp !== today)?.timestamp);
	});
</script>

<div class="flex flex-col gap-1" data-tour="team.stats.history">
	<label for="stats-compare" class="flex items-center gap-1.5 text-xs font-semibold">
		<i aria-hidden="true" class="ph-duotone ph-clock-counter-clockwise text-base-content/70"></i>
		{m.statsCompareWith()}
	</label>
	<select
		id="stats-compare"
		class="select select-bordered select-sm bg-base-100 w-44"
		aria-describedby="stats-compare-hint"
		onchange={(e) => setSelectedHistory(e.currentTarget.value)}
	>
		{#each getHistory()?.map((x) => x.timestamp) ?? [] as timestamp (timestamp)}
			<option selected={timestamp === getSelectedHistory()}>
				{timestamp}
			</option>
		{/each}
		{#if getHistory()?.length === 0 || getHistory() === undefined}
			<option selected disabled>{m.noHistory()}</option>
		{/if}
	</select>
	<p id="stats-compare-hint" class="text-base-content/60 max-w-56 text-xs">
		{m.statsCompareHint()}
	</p>
</div>
