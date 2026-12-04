<!--
	@component
	The agenda items of one conference the caller may follow (they review papers there), by
	committee, their own committees first and open. Following one tells them of papers handed in
	there on the channels they pick, a webhook included; their own committees' papers are in their
	summary anyway.
-->
<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import AgendaItemFollowRow from './AgendaItemFollowRow.svelte';

	interface Props {
		conferenceId: string;
		conferenceTitle: string;
		slackWorkspaceName?: string | null;
	}

	let { conferenceId, conferenceTitle, slackWorkspaceName }: Props = $props();

	const [items, storedWebhooks] = $derived(
		await Promise.all([
			client.liveQuery.myFollowableAgendaItems({
				__args: { conferenceId },
				title: true,
				committeeId: true,
				committeeAbbreviation: true,
				committeeName: true,
				ownCommittee: true,
				following: true,
				email: true,
				slack: true,
				digest: true,
				webhookId: true
			}),
			client.liveQuery.myNotificationWebhooks({ name: true, disabledAt: true })
		])
	);

	const webhooks = $derived(
		storedWebhooks.map((webhook) => ({
			id: webhook.id,
			name: webhook.name,
			disabled: !!webhook.disabledAt
		}))
	);

	type Item = (typeof items)[number];
	interface CommitteeGroup {
		id: string;
		label: string;
		own: boolean;
		items: Item[];
		following: number;
	}

	/** The items by committee, in the order the API answers (own committees first). */
	const committees = $derived.by(() => {
		const groups: CommitteeGroup[] = [];
		for (const item of items) {
			let committee = groups.find((group) => group.id === item.committeeId);
			if (!committee) {
				committee = {
					id: item.committeeId,
					label: `${item.committeeAbbreviation} – ${item.committeeName}`,
					own: item.ownCommittee,
					items: [],
					following: 0
				};
				groups.push(committee);
			}
			committee.items.push(item);
			if (item.following) committee.following += 1;
		}
		return groups;
	});

	const slackTestUnavailable = $derived(
		slackWorkspaceName ? undefined : m.notificationsTestNoWorkspace()
	);
</script>

<div
	class="bg-base-100 rounded-box border-base-300 flex flex-col border"
	data-testid="agenda-item-follows"
>
	<h3 class="bg-base-200/60 rounded-t-box px-4 py-2 font-bold">{conferenceTitle}</h3>
	{#each committees as committee (committee.id)}
		<details
			class="border-base-300 border-t px-4 py-2"
			open={committee.own || committee.following > 0}
		>
			<summary class="cursor-pointer font-medium">
				{committee.label}
				{#if committee.own}
					<span class="badge badge-sm badge-primary ml-1">{m.followAgendaItemsOwn()}</span>
				{/if}
				{#if committee.following > 0}
					<span class="badge badge-sm ml-1">
						{m.followAgendaItemsFollowing({ count: committee.following })}
					</span>
				{/if}
			</summary>
			<ul class="divide-base-300 divide-y">
				{#each committee.items as item (item.id)}
					<AgendaItemFollowRow {item} {webhooks} {slackTestUnavailable} />
				{/each}
			</ul>
		</details>
	{:else}
		<p class="text-base-content/70 px-4 py-3 text-sm">{m.followAgendaItemsNone()}</p>
	{/each}
</div>
