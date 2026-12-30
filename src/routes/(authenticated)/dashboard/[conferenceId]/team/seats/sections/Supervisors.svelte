<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import SeatsTableSection from '../SeatsTableSection.svelte';
	import { fetchAllLive } from '#lib/api/allRows';
	import { liveCount } from '#lib/api/liveCount';
	import { client } from '#lib/api/rumbleClient/client';
	import type { UserPreview } from '../userPreview';
	import InitialsButton from '../InitialsButton.svelte';
	import DownloadSupervisorDataBtn from '../downloads/DownloadSupervisorDataBtn.svelte';
	import AddParticipantBtn from '../AddParticipantBtn.svelte';

	interface Props {
		conferenceId: string;
	}

	let { conferenceId }: Props = $props();

	const where = $derived({ conference: { id: { eq: conferenceId } } });
	const [readSupervisors, count] = $derived(
		await Promise.all([
			fetchAllLive({
				count: () => client.query.conferenceSupervisorsCount({ __args: { where } }),
				page: (page) =>
					client.subscribe.conferenceSupervisors({
						__args: { where, orderBy: { id: 'asc' }, ...page },
						user: { id: true, givenName: true, familyName: true }
					})
			}),
			liveCount(client.subscribe.conferenceSupervisorsCount({ __args: { where } }))
		])
	);

	// The order argument cannot reach through to the user's name, so this sorts here.
	const supervisors = $derived(
		readSupervisors().sort((a, b) =>
			(a.user.familyName ?? '').localeCompare(b.user.familyName ?? '')
		)
	);

	let user = $state<Partial<UserPreview> | undefined>(undefined);
	let plansOwnAttendenceAtConference = $state(false);

	const addParticipant = async () => {
		if (!user?.id) return;
		await client.mutate.createConferenceSupervisor({
			__args: { userId: user.id, conferenceId, plansOwnAttendenceAtConference },
			id: true
		});
	};
</script>

<SeatsTableSection title={m.supervisors()}>
	{#snippet downloadButton()}
		<DownloadSupervisorDataBtn {conferenceId} />
	{/snippet}

	<thead>
		<tr>
			<td>
				<i aria-hidden="true" class="ph-duotone ph-users"></i>
			</td>
			<td>
				<i aria-hidden="true" class="ph-duotone ph-sigma"></i>
			</td>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td>
				{#if supervisors.length > 0}
					<div class="flex flex-wrap gap-1">
						{#each supervisors as supervisor (supervisor.id)}
							<InitialsButton
								given_name={supervisor.user.givenName}
								family_name={supervisor.user.familyName}
								userId={supervisor.user.id}
							/>
						{/each}

						{#snippet plansOwnAttendenceCheck()}
							<fieldset class="fieldset">
								<label class="label cursor-pointer">
									<span class="mr-4">{m.supervisorPlansOwnAttendance()}</span>
									<input
										type="checkbox"
										bind:checked={plansOwnAttendenceAtConference}
										class="checkbox"
									/>
								</label>
							</fieldset>
						{/snippet}

						<AddParticipantBtn
							bind:user
							targetRole={m.supervisor()}
							{addParticipant}
							formElements={[plansOwnAttendenceCheck]}
						/>
					</div>
				{:else}
					<i aria-hidden="true" class="ph-fill ph-minus text-gray-400"></i>
				{/if}
			</td>
			<td>
				{count.current}
			</td>
		</tr>
	</tbody>
</SeatsTableSection>
