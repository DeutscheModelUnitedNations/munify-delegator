<script lang="ts">
	import HeadDelegateMark from '#lib/components/delegationStatusTable/HeadDelegateMark.svelte';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import codenamize from '#lib/helpers/codenamize';
	import Flag from '#lib/components/Flag.svelte';
	import Drawer from '#lib/components/Drawer.svelte';
	import CountryStats from '#lib/components/countryStats/CountryStats.svelte';
	import InfoGrid from '#lib/components/infoGrid/index';
	import DelegationStatusTableWrapper from '#lib/components/delegationStatusTable/Wrapper.svelte';
	import { getFullTranslatedCountryNameFromISO3Code } from '#lib/utils/nationTranslationHelper.svelte.js';
	import { splitRole } from '#lib/helpers/conferenceRole';
	import { delegationSchoolsLabel } from '#lib/helpers/delegationSchools';
	import SupervisorContentCard from './SupervisorContentCard.svelte';
	import SupervisedParticipantEntry from './SupervisedParticipantEntry.svelte';
	import ApplicationDetailsEntries from './ApplicationDetailsEntries.svelte';
	import RoleApplicationsEntry from './RoleApplicationsEntry.svelte';
	import { fetchPostalConference, supervisedUserSelection } from './supervisedParticipant';
	import { paperCountOf } from './paperCount';

	interface Props {
		conferenceId: string;
		supervisorId: string;
		delegationId: string;
		isStateParticipantRegistration: boolean;
	}

	let { conferenceId, supervisorId, delegationId, isStateParticipantRegistration }: Props =
		$props();

	const [delegation, members, conference] = $derived(
		await Promise.all([
			client.liveQuery.delegation({
				__args: { id: delegationId },
				id: true,
				applied: true,
				entryCode: true,
				experience: true,
				motivation: true,
				appliedForRoles: {
					id: true,
					rank: true,
					role: { kind: true, icon: true, nation: { alpha2Code: true } }
				},
				assignedRole: {
					kind: true,
					name: true,
					icon: true,
					nation: { alpha2Code: true, alpha3Code: true }
				},
				// Every member, for the count and the "hidden member" rows; only the ones this
				// supervisor supervises are readable in detail, and those come from `members` below.
				members: { id: true, isHeadDelegate: true },
				// The author by participant row: `author` is null for a paper by a hidden member.
				papers: { authorParticipantId: true }
			}),
			client.liveQuery.delegationMembers({
				__args: {
					where: {
						delegationId: { eq: delegationId },
						supervisors: { id: { eq: supervisorId } }
					}
				},
				id: true,
				isHeadDelegate: true,
				conferenceParticipantId: true,
				assignedCommittee: { abbreviation: true },
				school: { name: true },
				user: supervisedUserSelection
			}),
			fetchPostalConference(conferenceId)
		])
	);

	const hiddenMembers = $derived(
		delegation.members.filter((x) => !members.some((member) => member.id === x.id))
	);
	const roleApplications = $derived(delegation.appliedForRoles.toSorted((a, b) => a.rank - b.rank));
	const assignedRole = $derived(splitRole(delegation.assignedRole));
	const assignedAlpha3 = $derived(assignedRole.nation?.alpha3Code);

	let countryInfoOpen = $state(false);
</script>

<!-- The row can vanish while the dashboard is open (deleted, or no longer readable): the query then
	answers nothing, and the card renders once more before the list drops it (#736). The guard nests
	the template one level deeper, which tips its cognitive score over the limit. -->
<!-- fallow-ignore-next-line complexity -->
{#if delegation}
	<SupervisorContentCard
		title={codenamize(delegation.id)}
		{isStateParticipantRegistration}
		applied={delegation.applied}
	>
		{#snippet detailSpace()}
			<InfoGrid.Grid>
				{#if isStateParticipantRegistration}
					<InfoGrid.Entry title={m.entryCode()} icon="ph-duotone ph-barcode">
						<span class="font-mono tracking-[0.3rem]">{delegation.entryCode}</span>
					</InfoGrid.Entry>
					<RoleApplicationsEntry icon="ph-duotone ph-flag" applications={roleApplications}>
						{#snippet role(roleApplication)}
							<Flag
								size="xs"
								alpha2Code={roleApplication.role.nation?.alpha2Code}
								nsa={roleApplication.role.kind === 'NON_STATE_ACTOR'}
								icon={roleApplication.role.icon ?? 'hand-pointing'}
							/>
						{/snippet}
					</RoleApplicationsEntry>
				{:else}
					<InfoGrid.Entry title={m.role()} icon="ph-duotone ph-flag">
						<div class="flex items-center gap-2">
							<Flag
								size="xs"
								alpha2Code={assignedRole.nation?.alpha2Code}
								nsa={!!assignedRole.nonStateActor}
								icon={assignedRole.nonStateActor?.icon ?? 'hand-pointing'}
							/>
							{#if assignedRole.nation}
								{getFullTranslatedCountryNameFromISO3Code(assignedRole.nation.alpha3Code)}
								<button
									type="button"
									class="btn btn-ghost btn-xs"
									onclick={() => (countryInfoOpen = true)}
								>
									<i aria-hidden="true" class="ph-duotone ph-globe-hemisphere-west"></i>
									{m.countryInfoButton()}
								</button>
							{:else if assignedRole.nonStateActor}
								{assignedRole.nonStateActor.name}
							{/if}
						</div>
					</InfoGrid.Entry>
				{/if}
				<InfoGrid.Entry
					title={m.delegationMembers()}
					icon="ph-duotone ph-users"
					content={delegation.members.length}
				/>
				{#if isStateParticipantRegistration}
					<ApplicationDetailsEntries
						school={delegationSchoolsLabel(members)}
						experience={delegation.experience}
						motivation={delegation.motivation}
					/>
				{/if}
			</InfoGrid.Grid>
		{/snippet}

		{#snippet memberSpace()}
			<DelegationStatusTableWrapper
				withPostalSatus={!isStateParticipantRegistration}
				withPaymentStatus={!isStateParticipantRegistration}
				withCommittee={!isStateParticipantRegistration}
				withPaperCount={!isStateParticipantRegistration}
				withEmail
				title={m.members()}
			>
				{#each members as member (member.id)}
					<SupervisedParticipantEntry
						user={member.user}
						{conferenceId}
						{conference}
						{isStateParticipantRegistration}
						headDelegate={member.isHeadDelegate}
						committee={!isStateParticipantRegistration
							? (member.assignedCommittee?.abbreviation ?? '')
							: undefined}
						withPaperCount={!isStateParticipantRegistration}
						paperCount={paperCountOf({
							papers: delegation.papers,
							conferenceParticipantId: member.conferenceParticipantId
						})}
					/>
				{/each}
				{#each hiddenMembers as member (member.id)}
					<tr>
						<td colspan="5" class="text-gray-500 italic">
							{m.hiddenMember()}
							{#if member.isHeadDelegate}
								<HeadDelegateMark />
							{/if}
							<span class="badge badge-ghost badge-sm ml-2 not-italic">
								<i aria-hidden="true" class="ph-duotone ph-link-break"></i>
								{m.hiddenMemberNotConnected()}
							</span>
						</td>
					</tr>
				{/each}
			</DelegationStatusTableWrapper>
		{/snippet}
	</SupervisorContentCard>

	{#if assignedAlpha3}
		<Drawer
			bind:open={countryInfoOpen}
			category={m.countryInfoButton()}
			title={m.countryInfoAbout({
				country: getFullTranslatedCountryNameFromISO3Code(assignedAlpha3)
			})}
			loading={false}
			width="min(56rem, 100vw)"
		>
			<!-- The drawer renders its content only while open, so nothing loads before -->
			<CountryStats
				countryCode={assignedAlpha3}
				comparison={{ conferenceId, roleId: delegation.assignedRole?.id }}
			/>
		</Drawer>
	{/if}
{/if}
