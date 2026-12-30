<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { client, type McpcalloutcomeEnum } from '#lib/api/rumbleClient/client';
	import AiAuditRow from './AiAuditRow.svelte';
	import { formatAuditTime } from './auditEntry';

	/**
	 * One page of the log (`AiAuditLog`): with who made each call where all are of one conference
	 * (`conferenceId`), else with the conference each was about.
	 */
	interface Props {
		entries: readonly {
			id: string;
			createdAt: Date;
			tool: string;
			outcome: McpcalloutcomeEnum;
			message: string | null;
			arguments: unknown;
			conferenceId: string;
			user: { givenName: string; familyName: string } | null;
		}[];
		conferenceId?: string;
	}

	let { entries, conferenceId }: Props = $props();

	const byPerson = $derived(conferenceId !== undefined);

	// The title (one's own log) and timezone (both) of each conference a call was about. One's own
	// calls may be about a conference one reads no longer (left its team), so such a call still
	// shows, without them.
	// Joined, so rows of the same conferences do not ask for them again.
	const conferenceIds = $derived(
		conferenceId ?? [...new Set(entries.map((entry) => entry.conferenceId))].sort().join(',')
	);
	const conferences = $derived(
		conferenceIds === ''
			? new Map<string, { title: string; timezone: string }>()
			: new Map(
					(
						await client.liveQuery.conferences({
							__args: { where: { id: { in: conferenceIds.split(',') } } },
							title: true,
							timezone: true
						})
					).map((conference) => [
						conference.id,
						{ title: conference.title, timezone: conference.timezone }
					])
				)
	);

	type Entry = Props['entries'][number];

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
