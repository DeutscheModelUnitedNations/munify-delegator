<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { logger } from '#lib/logger';
	import { errorToastMessage } from '#lib/utils/toast';
	import DashboardSection from '#lib/components/dashboard/DashboardSection.svelte';
	import StudentShipmentRow from './StudentShipmentRow.svelte';
	import { sendable, studentShipmentRows } from './studentShipments';

	/**
	 * A supervisor's students and where their documents are: those sent together in one envelope are
	 * ticked and said to be in the post at once, a report is taken back one by one.
	 */
	interface Props {
		conferenceId: string;
		userId: string;
	}

	let { conferenceId, userId }: Props = $props();

	const studentSelection = {
		user: { givenName: true, familyName: true },
		participant: { postalSentAt: true, postalArrivedAt: true }
	} as const;

	const [conference, supervisors] = $derived(
		await Promise.all([
			client.liveQuery.conference({ __args: { id: conferenceId }, postalLostAfterDays: true }),
			client.liveQuery.conferenceSupervisors({
				__args: {
					where: { conference: { id: { eq: conferenceId } }, user: { id: { eq: userId } } }
				},
				supervisedDelegationMembers: studentSelection,
				supervisedSingleParticipants: studentSelection
			})
		])
	);

	const rows = $derived(
		studentShipmentRows({
			registrations: supervisors.flatMap((supervisor) => [
				...supervisor.supervisedDelegationMembers,
				...supervisor.supervisedSingleParticipants
			]),
			lostAfterDays: conference.postalLostAfterDays
		})
	);
	const open = $derived(sendable(rows));

	const picked = new SvelteSet<string>();
	// Only those that may still be picked count, whatever changed since they were ticked
	const chosen = $derived(open.filter((row) => picked.has(row.participantId)));
	let busy = $state(false);

	async function report({ participantIds, sent }: { participantIds: string[]; sent: boolean }) {
		busy = true;
		try {
			await client.mutate.reportPostalSent({ __args: { conferenceId, participantIds, sent } });
			for (const id of participantIds) picked.delete(id);
			if (sent) toast.success(m.postalStudentsReported({ count: participantIds.length }));
		} catch (error) {
			logger.warn('Reporting the students’ documents as sent failed', error);
			toast.error(errorToastMessage(error));
		} finally {
			busy = false;
		}
	}

	function toggleAll(checked: boolean) {
		picked.clear();
		if (checked) for (const row of open) picked.add(row.participantId);
	}
</script>

{#if rows.length > 0}
	<DashboardSection
		icon="truck"
		title={m.postalStudentsTitle()}
		description={m.postalStudentsDescription()}
		tourAnchor="postal.students"
	>
		<div class="overflow-x-auto">
			<table class="table">
				<thead>
					<tr>
						<th class="w-0">
							<input
								type="checkbox"
								class="checkbox checkbox-sm"
								aria-label={m.selectAll()}
								disabled={open.length === 0}
								checked={open.length > 0 && chosen.length === open.length}
								onchange={(event) => toggleAll(event.currentTarget.checked)}
							/>
						</th>
						<th>{m.name()}</th>
						<th>{m.postalShipment()}</th>
						<th class="w-0"><span class="sr-only">{m.actions()}</span></th>
					</tr>
				</thead>
				<tbody>
					{#each rows as row (row.participantId)}
						<StudentShipmentRow
							{row}
							{busy}
							picked={picked.has(row.participantId)}
							onPick={(isPicked) =>
								isPicked ? picked.add(row.participantId) : picked.delete(row.participantId)}
							onUndo={() => report({ participantIds: [row.participantId], sent: false })}
						/>
					{/each}
				</tbody>
			</table>
		</div>

		<div
			class="border-base-300 mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4"
		>
			<p>{m.postalStudentsSelected({ count: chosen.length })}</p>
			<button
				type="button"
				class="btn btn-primary"
				disabled={busy || chosen.length === 0}
				onclick={() =>
					report({ participantIds: chosen.map((row) => row.participantId), sent: true })}
			>
				<i aria-hidden="true" class="ph-bold ph-check"></i>
				{m.postalReportStudentsSent()}
			</button>
		</div>
	</DashboardSection>
{/if}
