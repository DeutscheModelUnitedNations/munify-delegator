<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { client } from '#lib/api/rumbleClient/client';
	import AiAuditRow from './AiAuditRow.svelte';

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
			user: { givenName: true, familyName: true },
			conference: { title: true }
		})
	);

	/** The person who made a call in the team's log, the conference it was about in one's own. */
	function whoOf(entry: (typeof entries)[number]) {
		if (!byPerson) return entry.conference.title;
		return entry.user
			? `${entry.user.givenName} ${entry.user.familyName}`
			: m.aiAccessUnknownPerson();
	}

	const time = new Intl.DateTimeFormat(getLocale(), { dateStyle: 'short', timeStyle: 'medium' });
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
						time={time.format(new Date(entry.createdAt))}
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
