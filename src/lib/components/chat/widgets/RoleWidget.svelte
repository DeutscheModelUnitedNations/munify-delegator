<!--
	@component
	The participant's role once the assignment is released: the nation, non-state actor or custom
	role, their committee with its agenda items and the way to the seats. The team sees it as far
	as it reads the participant's registration (participant care, the chairs of the committee).
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { client } from '#lib/api/rumbleClient/client';
	import RoleFlag from '#lib/components/RoleFlag.svelte';
	import { roleDisplayName } from '#lib/helpers/conferenceRole';
	import { m } from '#lib/paraglide/messages';
	import WidgetAction from './WidgetAction.svelte';
	import WidgetFindIt from './WidgetFindIt.svelte';
	import WidgetPrivate from './WidgetPrivate.svelte';
	import type { WidgetContext } from './widgetContext';

	let { conferenceId, participantId, live }: WidgetContext = $props();

	const ROLE = {
		kind: true,
		name: true,
		icon: true,
		nation: { alpha2Code: true, alpha3Code: true }
	} as const;

	const [members, singles] = $derived(
		participantId
			? await Promise.all([
					client.liveQuery.delegationMembers({
						__args: { where: { conferenceParticipantId: { eq: participantId } } },
						assignedCommittee: { name: true, agendaItems: { title: true } },
						delegation: { assignedRole: ROLE }
					}),
					client.liveQuery.singleParticipants({
						__args: { where: { conferenceParticipantId: { eq: participantId } } },
						assignedRole: ROLE
					})
				])
			: [[], []]
	);
	const member = $derived(members.at(0));
	const single = $derived(singles.at(0));
	const role = $derived(member?.delegation.assignedRole ?? single?.assignedRole ?? null);
	const committee = $derived(member?.assignedCommittee ?? null);
	const readable = $derived(!!member || !!single);
</script>

{#if !readable}
	<WidgetPrivate />
{:else if !role}
	<p class="text-base-content/70 text-sm">{m.chatWidgetRoleNone()}</p>
{:else}
	<div class="flex items-center gap-3">
		<RoleFlag {role} size="md" />
		<div class="min-w-0">
			<p class="font-semibold">{roleDisplayName(role)}</p>
			{#if committee}
				<p class="text-base-content/70 text-sm">{committee.name}</p>
			{/if}
		</div>
	</div>
	{#if committee && committee.agendaItems.length > 0}
		<div class="text-sm">
			<p class="text-base-content/70 text-xs font-semibold">{m.chatWidgetRoleAgenda()}</p>
			<ul class="list-inside list-disc">
				{#each committee.agendaItems as item (item.id)}
					<li>{item.title}</li>
				{/each}
			</ul>
		</div>
	{/if}
{/if}
<WidgetFindIt path={m.chatWidgetPathDashboard()} />
<div class="flex flex-wrap gap-2">
	<WidgetAction
		{live}
		primary
		icon="chair"
		label={m.chatWidgetToSeats()}
		href={resolve(`dashboard/${conferenceId}/seats`)}
	/>
</div>
