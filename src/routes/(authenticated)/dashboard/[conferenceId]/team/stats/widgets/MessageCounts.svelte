<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import MaskedCountValue from './MaskedCountValue.svelte';

	let { conferenceId }: { conferenceId: string } = $props();

	const masked = { count: true, fewerThanFive: true } as const;
	const perKind = {
		team: true,
		direct: true,
		delegationGroups: true,
		committeeGroups: true,
		roleGroups: true,
		total: true
	} as const;

	// The messages ignore the filter, so it is not part of the query.
	const stats = $derived(
		await client.query.getConferenceStatistics({
			__args: { conferenceId },
			messages: {
				messages: perKind,
				chats: perKind,
				inboxes: {
					participantCare: masked,
					chairs: masked,
					consultants: masked,
					trustedPersons: masked,
					roleSupport: masked
				},
				committeeInboxes: {
					committeeId: true,
					name: true,
					abbreviation: true,
					chairs: masked,
					consultants: masked
				}
			}
		})
	);
	const messages = $derived(stats.messages.messages);
	const chats = $derived(stats.messages.chats);
	const inboxes = $derived(stats.messages.inboxes);
	const committeeInboxes = $derived(stats.messages.committeeInboxes);

	const kinds = $derived([
		{
			label: m.statsMessagesToTeam(),
			icon: 'ph-lifebuoy',
			messages: messages.team,
			chats: chats.team
		},
		{
			label: m.statsMessagesDirect(),
			icon: 'ph-chats',
			messages: messages.direct,
			chats: chats.direct
		},
		{
			label: m.statsMessagesDelegationGroups(),
			icon: 'ph-users-three',
			messages: messages.delegationGroups,
			chats: chats.delegationGroups
		},
		{
			label: m.statsMessagesCommitteeGroups(),
			icon: 'ph-chalkboard-teacher',
			messages: messages.committeeGroups,
			chats: chats.committeeGroups
		},
		{
			label: m.statsMessagesRoleGroups(),
			icon: 'ph-masks-theater',
			messages: messages.roleGroups,
			chats: chats.roleGroups
		}
	]);

	const inboxRows = $derived([
		{ label: m.chatInboxParticipantCare(), value: inboxes.participantCare },
		{ label: m.chatInboxChairs(), value: inboxes.chairs },
		{ label: m.chatInboxConsultants(), value: inboxes.consultants },
		{ label: m.chatInboxTrustedPersons(), value: inboxes.trustedPersons },
		{ label: m.chatInboxRoleSupportKind(), value: inboxes.roleSupport }
	]);

	let byCommitteeOpen = $state(false);
</script>

<section
	class="card border border-base-300 bg-base-200 col-span-2 md:col-span-12"
	aria-labelledby="stats-messages-heading"
>
	<div class="card-body p-4">
		<h2 id="stats-messages-heading" class="card-title text-base font-semibold">
			<i aria-hidden="true" class="ph-duotone ph-chat-circle-dots text-base-content/70"></i>
			{m.statsMessages()}
		</h2>
		<p class="text-xs text-base-content/60">{m.statsMessagesDescription()}</p>

		<div class="stats stats-vertical sm:stats-horizontal w-full max-sm:grid-cols-2 mt-2">
			<div class="stat py-3 px-4">
				<div class="stat-title text-xs">{m.statsMessagesTotal()}</div>
				<div class="stat-value text-2xl">{messages.total}</div>
				<div class="stat-desc">{m.statsMessagesInChats({ count: chats.total })}</div>
			</div>
			{#each kinds as kind (kind.label)}
				<div class="stat py-3 px-4">
					<div class="stat-title text-xs flex items-center gap-1">
						<i aria-hidden="true" class="ph-duotone {kind.icon}"></i>
						{kind.label}
					</div>
					<div class="stat-value text-2xl">{kind.messages}</div>
					<div class="stat-desc">{m.statsMessagesInChats({ count: kind.chats })}</div>
				</div>
			{/each}
		</div>

		{#if messages.total === 0}
			<p class="text-sm text-base-content/60 mt-2">{m.statsMessagesNone()}</p>
		{/if}

		<div class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
			<div>
				<h3 class="text-sm font-semibold mb-2">{m.statsMessagesByInbox()}</h3>
				<table class="table table-sm">
					<tbody>
						{#each inboxRows as row (row.label)}
							<tr>
								<th scope="row" class="font-normal">{row.label}</th>
								<td class="text-right font-semibold tabular-nums">
									<MaskedCountValue value={row.value} />
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<p class="text-xs text-base-content/60 self-end">{m.statsMessagesMaskingNote()}</p>
		</div>

		{#if committeeInboxes.length > 0}
			<div
				class="collapse collapse-arrow border border-base-300 mt-3 {byCommitteeOpen
					? 'collapse-open'
					: ''}"
			>
				<button
					type="button"
					class="collapse-title w-full cursor-pointer py-2 min-h-0 text-left text-sm font-medium"
					aria-expanded={byCommitteeOpen}
					onclick={() => (byCommitteeOpen = !byCommitteeOpen)}
				>
					{m.statsMessagesByCommittee()}
				</button>
				<div class="collapse-content overflow-x-auto">
					<table class="table table-sm">
						<thead>
							<tr>
								<th scope="col">{m.statsMessagesCommitteeColumn()}</th>
								<th scope="col" class="text-right">{m.chatInboxChairs()}</th>
								<th scope="col" class="text-right">{m.chatInboxConsultants()}</th>
							</tr>
						</thead>
						<tbody>
							{#each committeeInboxes as committee (committee.committeeId)}
								<tr>
									<th scope="row" class="font-normal">
										<span class="badge badge-primary badge-sm" title={committee.name}>
											{committee.abbreviation || committee.name}
										</span>
									</th>
									<td class="text-right tabular-nums">
										<MaskedCountValue value={committee.chairs} />
									</td>
									<td class="text-right tabular-nums">
										<MaskedCountValue value={committee.consultants} />
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			</div>
		{/if}
	</div>
</section>
