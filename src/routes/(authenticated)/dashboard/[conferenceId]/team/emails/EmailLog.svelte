<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import PagedList from '#lib/components/table/PagedList.svelte';
	import EmailLogTable from '#lib/components/EmailLogTable.svelte';

	interface Props {
		conferenceId: string;
	}

	let { conferenceId }: Props = $props();

	const where = $derived({ conferenceId: { eq: conferenceId } });
</script>

<section class="flex flex-col gap-2" data-tour="team.emails.log">
	<h2 class="text-lg font-bold">{m.emailSettingsLog()}</h2>
	<p class="text-base-content/70 text-sm">{m.emailSettingsLogDescription()}</p>
	<PagedList
		count={() => client.liveQuery.emailLogsCount({ __args: { where } })}
		page={(page) =>
			client.liveQuery.emailLogs({
				__args: { where, orderBy: { createdAt: 'desc', id: 'desc' }, ...page },
				kind: true,
				status: true,
				email: true,
				error: true,
				createdAt: true,
				sentAt: true,
				trigger: true,
				user: { givenName: true, familyName: true },
				sentBy: { givenName: true, familyName: true }
			})}
	>
		{#snippet children(entries)}{@render table(entries)}{/snippet}
		{#snippet empty()}{@render table([])}{/snippet}
	</PagedList>
</section>

{#snippet table(entries: ComponentProps<typeof EmailLogTable>['entries'])}
	<EmailLogTable {entries} empty={m.emailSettingsLogEmpty()} class="max-h-96 overflow-y-auto" />
{/snippet}
