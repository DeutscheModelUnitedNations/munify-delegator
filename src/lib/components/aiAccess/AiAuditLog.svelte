<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import PagedList from '#lib/components/table/PagedList.svelte';
	import AiAuditTable from './AiAuditTable.svelte';

	/**
	 * The calls AI assistants made, the latest first, a page at a time: those in one conference with
	 * who made them (the team's log), or one person's in every conference with where (their account
	 * page).
	 */
	type Props = { conferenceId: string; userId?: never } | { userId: string; conferenceId?: never };

	let { conferenceId, userId }: Props = $props();

	const where = $derived(
		conferenceId !== undefined ? { conferenceId: { eq: conferenceId } } : { userId: { eq: userId } }
	);
</script>

<PagedList
	count={() => client.subscribe.mcpAuditEntriesCount({ __args: { where } })}
	page={(page) =>
		client.subscribe.mcpAuditEntries({
			__args: { where, orderBy: { createdAt: 'desc', id: 'desc' }, ...page },
			createdAt: true,
			tool: true,
			outcome: true,
			message: true,
			durationMs: true,
			arguments: true,
			conferenceId: true,
			user: { givenName: true, familyName: true }
		})}
>
	{#snippet children(entries)}
		<AiAuditTable {entries} {conferenceId} />
	{/snippet}
	{#snippet empty()}
		<p class="py-6 text-center opacity-60">{m.aiAccessLogEmpty()}</p>
	{/snippet}
</PagedList>
