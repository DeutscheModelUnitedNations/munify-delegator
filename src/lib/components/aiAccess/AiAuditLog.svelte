<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { client } from '#lib/api/rumbleClient/client';
	import AiAuditRow from './AiAuditRow.svelte';
	import { formatAuditTime } from './auditEntry';

	/**
	 * The latest 200 calls AI assistants made: those in one conference with who made them (the team's
	 * log), or one person's in every conference with where (their account page).
	 */
	type Props = { conferenceId: string; userId?: never } | { userId: string; conferenceId?: never };

	let { conferenceId, userId }: Props = $props();

	const byPerson = $derived(conferenceId !== undefined);

	const entries = $derived(
		await client.liveQuery.mcpAuditEntries({
			__args: {
				where:
					conferenceId !== undefined
						? { conferenceId: { eq: conferenceId } }
						: { userId: { eq: userId } },
				orderBy: { createdAt: 'desc' },
				limit: 200
			},
			createdAt: true,
			tool: true,
			outcome: true,
			message: true,
			durationMs: true,
			arguments: true,
			conferenceId: true,
			user: { givenName: true, familyName: true }
		})
	);

	// The title (one's own log) and timezone (both) of each conference a call was about. One's own
	// calls may be about a conference one reads no longer (left its team), so such a call still
	// shows, without them.
	const conferenceIds = $derived(
		conferenceId !== undefined
			? [conferenceId]
			: [...new Set(entries.map((entry) => entry.conferenceId))]
	);
	const conferences = $derived(
		conferenceIds.length === 0
			? new Map<string, { title: string; timezone: string }>()
			: new Map(
					(
						await client.liveQuery.conferences({
							__args: { where: { id: { in: conferenceIds } } },
							title: true,
							timezone: true
						})
					).map((conference) => [
						conference.id,
						{ title: conference.title, timezone: conference.timezone }
					])
				)
	);

	type Entry = (typeof entries)[number];

	const personOf = (user: Entry['user']) =>
		user ? `${user.givenName} ${user.familyName}` : m.aiAccessUnknownPerson();
	const conferenceTitleOf = (id: string) =>
		conferences.get(id)?.title ?? m.aiAccessUnknownConference();

	/** The person who made a call in the team's log, the conference it was about in one's own. */
	function whoOf(entry: Entry) {
		return byPerson ? personOf(entry.user) : conferenceTitleOf(entry.conferenceId);
	}

	function timeOf(entry: Entry) {
		return formatAuditTime({
			createdAt: entry.createdAt,
			timeZone: conferences.get(entry.conferenceId)?.timezone,
			locale: getLocale()
		});
	}
</script>

{#if entries.length === 0}
	<p class="py-6 text-center opacity-60">{m.aiAccessLogEmpty()}</p>
{:else}
	<div class="overflow-x-auto">
		<table class="table-zebra table-sm table">
			<thead>
				<tr>
					<th>{m.aiAccessColumnTime()}</th>
					<th>{byPerson ? m.aiAccessColumnPerson() : m.aiAccessColumnConference()}</th>
					<th>{m.aiAccessColumnTool()}</th>
					<th>{m.aiAccessColumnOutcome()}</th>
					<th>{m.aiAccessColumnDetails()}</th>
				</tr>
			</thead>
			<tbody>
				{#each entries as entry (entry.id)}
					<AiAuditRow
						time={timeOf(entry)}
						who={whoOf(entry)}
						tool={entry.tool}
						outcome={entry.outcome}
						message={entry.message}
						args={entry.arguments}
					/>
				{/each}
			</tbody>
		</table>
	</div>
{/if}
