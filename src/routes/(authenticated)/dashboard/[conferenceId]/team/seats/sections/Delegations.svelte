<script lang="ts">
	import { LIST_LIMITS } from '#lib/api/listLimits';
	import { m } from '#lib/paraglide/messages';
	import SeatsTableSection from '../SeatsTableSection.svelte';
	import { client } from '#lib/api/rumbleClient/client';
	import type { UserPreview } from '../userPreview';
	import { getFullTranslatedCountryNameFromISO3Code } from '#lib/utils/nationTranslationHelper.svelte.js';
	import Flag from '#lib/components/Flag.svelte';
	import EmptySeatBtn from '../EmptySeatBtn.svelte';
	import SeatedMembers from '../SeatedMembers.svelte';
	import DelegationMembersMenu from '../DelegationMembersMenu.svelte';

	interface Props {
		conferenceId: string;
	}

	let { conferenceId }: Props = $props();

	// In one derived, so none of the three waits on another.
	const [committees, nationRoles, delegations] = $derived(
		await Promise.all([
			client.subscribe.committees({
				__args: { where: { conferenceId: { eq: conferenceId } } },
				id: true,
				name: true,
				abbreviation: true,
				numOfSeatsPerDelegation: true
			}),
			client.subscribe.conferenceRoles({
				__args: {
					where: {
						conferenceId: { eq: conferenceId },
						kind: { eq: 'NATION' },
						committees: { conferenceId: { eq: conferenceId } }
					}
				},
				id: true,
				nation: { alpha2Code: true, alpha3Code: true },
				committees: {
					__args: { limit: LIST_LIMITS.roleCommittees },
					id: true,
					numOfSeatsPerDelegation: true
				}
			}),
			client.subscribe.delegations({
				__args: {
					where: {
						conferenceId: { eq: conferenceId },
						assignedRole: { kind: { eq: 'NATION' } }
					},
					limit: LIST_LIMITS.seatedDelegations
				},
				id: true,
				assignedRoleId: true,
				members: {
					__args: { limit: LIST_LIMITS.delegationMembers },
					id: true,
					isHeadDelegate: true,
					school: { name: true },
					assignedCommittee: { id: true, abbreviation: true },
					user: { id: true, givenName: true, familyName: true }
				}
			})
		])
	);

	/** The nations seated in the conference's committees, each with the id of its role. */
	const nations = $derived(
		nationRoles.flatMap((role) =>
			role.nation
				? [
						{
							roleId: role.id,
							alpha2Code: role.nation.alpha2Code,
							alpha3Code: role.nation.alpha3Code,
							committees: role.committees
						}
					]
				: []
		)
	);

	const sortedNations = $derived(
		[...nations].sort((a, b) =>
			getFullTranslatedCountryNameFromISO3Code(a.alpha3Code).localeCompare(
				getFullTranslatedCountryNameFromISO3Code(b.alpha3Code)
			)
		)
	);

	let user = $state<Partial<UserPreview> | undefined>(undefined);

	const addParticipant = async ({
		roleId,
		committeeId
	}: {
		roleId: string;
		committeeId: string;
	}) => {
		if (!user?.id) return;
		await client.mutate.createAppliedDelegationMember({
			__args: {
				userId: user.id,
				conferenceId,
				assignedRoleId: roleId,
				assignedCommitteeId: committeeId
			},
			id: true
		});
	};

	type Nation = (typeof sortedNations)[number];
	type Committee = (typeof committees)[number];
	type Delegation = (typeof delegations)[number];

	/** Per committee: how many of its seats are taken, and how many the nations have in it. */
	const committeeSeats = $derived(
		new Map(
			committees.map((committee) => [
				committee.id,
				{
					occupied: delegations.reduce(
						(acc, delegation) =>
							acc +
							delegation.members.filter((dm) => dm.assignedCommittee?.id === committee.id).length,
						0
					),
					total: nations.reduce(
						(acc, nation) =>
							acc +
							(nation.committees.find((c) => c.id === committee.id)?.numOfSeatsPerDelegation ?? 0),
						0
					)
				}
			])
		)
	);

	/** The seats a nation has across this conference's committees. */
	function nationSeatTotal(nation: Nation) {
		const committeeIds = committees.map((c) => c.id);
		return nation.committees.reduce(
			(acc, committee) =>
				committeeIds.includes(committee.id) ? acc + committee.numOfSeatsPerDelegation : acc,
			0
		);
	}

	const seatLabel = ({ nation, committee }: { nation: Nation; committee: Committee }) =>
		`${getFullTranslatedCountryNameFromISO3Code(nation.alpha3Code)} / ${committee.abbreviation}`;

	/** `count` keys for an `{#each}` that renders one thing per seat. */
	const seatKeys = (count: number) => Array.from({ length: count }, (_, seat) => seat);
</script>

{#snippet addParticipantBtn(
	nation: Nation,
	committee: Committee,
	delegation: Delegation | undefined,
	warning: boolean = false
)}
	<EmptySeatBtn
		seat={{
			delegationId: delegation?.id,
			roleId: nation.roleId,
			committeeId: committee.id,
			seatLabel: seatLabel({ nation, committee })
		}}
		bind:user
		addParticipant={async () =>
			await addParticipant({ roleId: nation.roleId, committeeId: committee.id })}
		{warning}
	/>
{/snippet}

<!-- The seats a nation's delegation has in one committee: who sits there, and free seats to fill. -->
{#snippet seatCell(
	nation: Nation,
	committee: Committee,
	delegation: Delegation | undefined,
	sumSeats: number
)}
	{@const seatsPerCommittee = committee.numOfSeatsPerDelegation}
	{@const assignedDelegationMember = (delegation?.members ?? []).filter(
		(dm) => dm.assignedCommittee?.id === committee.id
	)}
	{#if !delegation}
		{#each seatKeys(seatsPerCommittee) as seat (seat)}
			{@render addParticipantBtn(nation, committee, delegation)}
		{/each}
	{:else if assignedDelegationMember.length > 0}
		<div class="flex justify-center gap-1">
			<SeatedMembers
				members={assignedDelegationMember}
				delegationId={delegation.id}
				seatLabel={seatLabel({ nation, committee })}
			/>

			{#each seatKeys(seatsPerCommittee - assignedDelegationMember.length) as seat (seat)}
				{@render addParticipantBtn(nation, committee, delegation)}
			{/each}
		</div>
	{:else if delegation.members.length < sumSeats}
		{#each seatKeys(seatsPerCommittee) as seat (seat)}
			{@render addParticipantBtn(
				nation,
				committee,
				delegation,
				delegation.members.some((x) => !x.assignedCommittee)
			)}
		{/each}
	{:else}
		<div class="tooltip" data-tip={m.committeeAssignment()}>
			<div
				class="border-info flex h-8 w-10 items-center justify-center rounded-field border border-dotted"
			>
				<i aria-hidden="true" class="ph-fill ph-hourglass-medium text-info"></i>
			</div>
		</div>
	{/if}
{/snippet}

{#snippet nationRow(nation: Nation)}
	{@const delegation = delegations.find((d) => d.assignedRoleId === nation.roleId)}
	{@const sumSeats = nationSeatTotal(nation)}
	<tr>
		<!-- above the cells it covers when scrolled sideways (their tooltips are positioned too); its
		     background is the table's, which follows the zebra stripes -->
		<th class="z-10 text-left font-normal">
			<div class="flex flex-col items-start gap-1.5">
				<div class="flex items-center gap-2">
					<Flag alpha2Code={nation.alpha2Code} size="xs" />
					{nation.alpha3Code.toUpperCase()}
				</div>
				<span class="text-left text-xs text-gray-400">
					{getFullTranslatedCountryNameFromISO3Code(nation.alpha3Code)}
				</span>
			</div>
		</th>
		{#each committees as committee (committee.id)}
			{#if nation.committees.find((c) => c.id === committee.id)}
				<td>{@render seatCell(nation, committee, delegation, sumSeats)}</td>
			{:else}
				<td>
					<div class="flex justify-center gap-2 opacity-20">
						{#each seatKeys(committee.numOfSeatsPerDelegation) as seat (seat)}
							<i aria-hidden="true" class="ph-fill ph-dot-outline text-[8px]"></i>
						{/each}
					</div>
				</td>
			{/if}
		{/each}
		<td>
			{delegation?.members.length ?? 0}
			{#if sumSeats !== (delegation?.members.length ?? 0)}
				<span class="text-xs">/ {sumSeats} </span>
			{/if}
		</td>
		<td>
			<DelegationMembersMenu {delegation} />
		</td>
	</tr>
{/snippet}

<SeatsTableSection tourAnchor="team.seats.delegations">
	<!-- above the pinned first column, so the rows scroll under the header, corner included; only
	     the corner is a <th>: the table pins every <th> to the left edge -->
	<thead class="z-30">
		<tr>
			<th class="bg-base-100"></th>
			{#each committees as committee (committee.id)}
				{@const seats = committeeSeats.get(committee.id)}
				<td>
					<div class="flex flex-col items-center">
						<span class="text-lg font-bold">{committee.abbreviation}</span>
						<span class="text-sm font-normal">
							<span class={seats?.occupied === seats?.total ? 'font-normal' : 'font-bold'}>
								{seats?.occupied ?? 0}
							</span>
							<span class="text-xs opacity-70">/ {seats?.total ?? 0}</span>
						</span>
					</div>
				</td>
			{/each}
			<td><i aria-hidden="true" class="ph-duotone ph-sigma"></i></td>
			<td><i aria-hidden="true" class="ph-duotone ph-users"></i></td>
		</tr>
	</thead>
	<tbody>
		{#each sortedNations as nation (nation.alpha3Code)}
			{@render nationRow(nation)}
		{/each}
	</tbody>
</SeatsTableSection>
