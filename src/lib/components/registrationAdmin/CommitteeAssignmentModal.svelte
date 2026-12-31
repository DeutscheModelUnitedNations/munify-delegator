<script lang="ts">
	import { LIST_LIMITS } from '#lib/api/listLimits';
	import { client } from '#lib/api/rumbleClient/client';
	import Modal from '#lib/components/Modal.svelte';
	import { m } from '#lib/paraglide/messages';
	import formatNames from '#lib/helpers/formatNames';
	import { toast } from 'svelte-sonner';
	import { genericPromiseToastMessages } from '#lib/utils/toast';

	interface Member {
		id: string;
		user: { givenName: string | null; familyName: string | null };
		assignedCommittee: { id: string } | null;
	}

	interface Props {
		open: boolean;
		members?: Member[];
		/** The delegation's nation role; a non-state actor sits in no committee */
		nationRoleId?: string | null;
		conferenceId: string;
	}

	let {
		open = $bindable(false),
		members: unsortedMembers,
		nationRoleId,
		conferenceId
	}: Props = $props();

	// Only fetched while the modal is open: a closed modal shows nothing.
	const committees = $derived(
		open
			? await client.subscribe.committees({
					__args: { where: { conferenceId: { eq: conferenceId } }, limit: LIST_LIMITS.committees },
					id: true,
					abbreviation: true,
					roles: { __args: { limit: LIST_LIMITS.committeeRoles }, id: true }
				})
			: []
	);

	// Only the committees the delegation's nation actually holds a seat in.
	let filteredCommittees = $derived(
		committees.filter((committee) => committee.roles.some((role) => role.id === nationRoleId))
	);

	const sortKey = (member: Member) =>
		`${member.user.familyName ?? ''}${member.user.givenName ?? ''}`;

	let members = $derived(unsortedMembers?.toSorted((a, b) => sortKey(a).localeCompare(sortKey(b))));

	let loading = $state(false);

	/** Runs one committee mutation, with its toast, and keeps every button disabled meanwhile. */
	async function runAssignment(promise: Promise<unknown>) {
		loading = true;
		try {
			toast.promise(promise, genericPromiseToastMessages);
			await promise;
		} finally {
			loading = false;
		}
	}

	function resetAssignments() {
		if (!members) return;
		return runAssignment(
			client.mutate.assignCommitteesToDelegationMembers({
				__args: {
					conferenceId,
					assignments: members.map((member) => ({
						delegationMemberId: member.id,
						committeeId: null
					}))
				},
				assignedCommittee: { id: true }
			})
		);
	}

	function assign({ memberId, committeeId }: { memberId: string; committeeId: string }) {
		return runAssignment(
			Promise.resolve(
				client.mutate.updateDelegationMemberCommittee({
					__args: { assignedCommitteeId: committeeId, id: memberId },
					id: true
				})
			)
		);
	}

	const hasTable = $derived(!!members?.length && filteredCommittees.length > 0);
</script>

{#snippet action()}
	<button class="btn btn-error" onclick={resetAssignments}>
		<i aria-hidden="true" class="ph-fill ph-arrow-counter-clockwise"></i>
		{m.reset()}
	</button>
	<button class="btn btn-primary" onclick={() => (open = false)}>
		<i aria-hidden="true" class="ph-fill ph-check"></i>
		{m.done()}
	</button>
{/snippet}

{#snippet assignButton(member: Member, committee: { id: string; abbreviation: string })}
	{@const active = member.assignedCommittee?.id === committee.id}
	<button
		class="btn btn-square btn-sm {active ? 'btn-success' : ''} {loading && 'disabled'}"
		aria-label={committee.abbreviation}
		aria-pressed={active}
		onclick={() => assign({ memberId: member.id, committeeId: committee.id })}
	>
		{#if loading}
			<i aria-hidden="true" class="ph-duotone animate-spin ph-spinner-gap"></i>
		{:else}
			<i aria-hidden="true" class="ph-duotone {active ? 'ph-check' : 'ph-plus'}"></i>
		{/if}
	</button>
{/snippet}

<Modal bind:open title={m.committeeAssignment()} {action} fullWidth>
	{#if hasTable && members}
		<table class="table">
			<thead>
				<tr>
					<th>{m.name()}</th>
					{#each filteredCommittees as committee (committee.id)}
						<th>{committee.abbreviation}</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each members as member (member.id)}
					<tr>
						<td>
							{formatNames({
								givenName: member.user.givenName ?? undefined,
								familyName: member.user.familyName ?? undefined
							})}
						</td>
						{#each filteredCommittees as committee (committee.id)}
							<td>{@render assignButton(member, committee)}</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	{/if}
</Modal>
