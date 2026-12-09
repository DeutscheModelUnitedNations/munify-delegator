<!--
	@component
	A supervisor's students and their application documents as a matrix (`studentProgressRows`): a
	status per document, the guardian sheet and its post. Students fill in and sign until their
	sheet is issued; the supervisor prints the sheets of those ticked (one PDF, only the pages that
	are signed and sent unless all are asked for), hands them out, collects them signed and says
	which went off together in one envelope. A report is taken back one by one.
-->
<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { logger } from '#lib/logger';
	import { roleDisplayName, type NamedRole } from '#lib/helpers/conferenceRole';
	import { asDocumentStatus } from '#lib/components/documents/labels';
	import DashboardSection from '#lib/components/dashboard/DashboardSection.svelte';
	import StudentProgressRow from './StudentProgressRow.svelte';
	import StatusLegend from './StatusLegend.svelte';
	import ProgressCounts from './ProgressCounts.svelte';
	import SelectionBar from './SelectionBar.svelte';
	import {
		documentColumns,
		printable,
		progressCounts,
		studentProgressRows,
		unfinished,
		type SupervisedStudent
	} from './studentProgress';

	interface Props {
		conferenceId: string;
		/** The supervisor. */
		userId: string;
		/** Once roles are given out, only students who got one are listed. */
		assignmentReleased: boolean;
	}

	let { conferenceId, userId, assignmentReleased }: Props = $props();

	const studentSelection = {
		user: { givenName: true, familyName: true },
		participant: {
			userId: true,
			postalSentAt: true,
			postalSentById: true,
			postalArrivedAt: true,
			guardianSheets: { supersededAt: true, downloadedAt: true, downloadedById: true }
		}
	} as const;

	const [conference, supervisors, statuses, documents] = $derived(
		await Promise.all([
			client.liveQuery.conference({ __args: { id: conferenceId }, postalLostAfterDays: true }),
			client.liveQuery.conferenceSupervisors({
				__args: {
					where: { conference: { id: { eq: conferenceId } }, user: { id: { eq: userId } } }
				},
				supervisedDelegationMembers: {
					...studentSelection,
					delegation: { assignedRole: { name: true, nation: { alpha3Code: true } } }
				},
				supervisedSingleParticipants: { ...studentSelection, assignedRole: { name: true } }
			}),
			client.liveQuery.documentStatuses({
				__args: { conferenceId },
				participantId: true,
				documentId: true,
				status: true,
				guardiansSign: true
			}),
			client.liveQuery.conferenceDocuments({
				__args: { conferenceId },
				title: true,
				sortOrder: true
			})
		])
	);

	const students = $derived.by((): SupervisedStudent[] => {
		const of = (
			registration: {
				user: { givenName: string | null; familyName: string | null };
				participant: SupervisedStudent['participant'] & { userId: string };
			},
			role: NamedRole | null
		): SupervisedStudent[] =>
			assignmentReleased && !role
				? []
				: [
						{
							userId: registration.participant.userId,
							givenName: registration.user.givenName,
							familyName: registration.user.familyName,
							role: roleDisplayName(role),
							participant: registration.participant
						}
					];
		return supervisors.flatMap((supervisor) => [
			...supervisor.supervisedDelegationMembers.flatMap((member) =>
				of(member, member.delegation.assignedRole)
			),
			...supervisor.supervisedSingleParticipants.flatMap((single) =>
				of(single, single.assignedRole)
			)
		]);
	});

	const rows = $derived(
		studentProgressRows({
			students,
			statuses: statuses.map((entry) => ({
				participantId: entry.participantId,
				documentId: entry.documentId,
				status: asDocumentStatus(entry.status),
				guardiansSign: entry.guardiansSign
			})),
			lostAfterDays: conference.postalLostAfterDays,
			viewer: userId
		})
	);
	const columns = $derived(documentColumns({ documents, rows }));
	const counts = $derived(progressCounts(rows));

	let onlyUnfinished = $state(false);
	const shown = $derived(onlyUnfinished ? rows.filter(unfinished) : rows);

	const picked = new SvelteSet<string>();
	// Only those that may still be picked count, whatever changed since they were ticked
	const pickable = $derived(shown.filter(printable));
	const chosen = $derived(pickable.filter((row) => picked.has(row.participantId)));

	let busy = $state(false);

	function toggleAll(checked: boolean) {
		picked.clear();
		if (checked) for (const row of pickable) picked.add(row.participantId);
	}

	async function report({ participantIds, sent }: { participantIds: string[]; sent: boolean }) {
		busy = true;
		try {
			await client.mutate.reportPostalSent({ __args: { conferenceId, participantIds, sent } });
			if (sent) {
				for (const id of participantIds) picked.delete(id);
				toast.success(m.postalStudentsReported({ count: participantIds.length }));
			}
		} catch (error) {
			logger.warn('Reporting the students’ guardian sheets as sent failed', error);
		} finally {
			busy = false;
		}
	}
</script>

{#if rows.length === 0}
	<div role="status" class="alert alert-info alert-soft">
		<i aria-hidden="true" class="ph-duotone ph-info text-xl"></i>
		<span>{m.studentDocumentsNoStudents()}</span>
	</div>
{:else}
	<p class="text-base-content/80">{m.studentDocumentsIntro()}</p>

	<ProgressCounts {counts} total={rows.length} />

	<DashboardSection
		icon="table"
		title={m.studentDocumentsMatrixTitle()}
		description={m.studentDocumentsMatrixDescription()}
		tourAnchor="students.matrix"
	>
		<label class="label mb-2 cursor-pointer gap-2">
			<input type="checkbox" class="toggle toggle-sm" bind:checked={onlyUnfinished} />
			{m.studentDocumentsOnlyUnfinished()}
		</label>

		<div class="overflow-x-auto">
			<table class="table-sm table" data-testid="student-documents">
				<thead>
					<tr>
						<th class="w-0">
							<input
								type="checkbox"
								class="checkbox checkbox-sm"
								aria-label={m.selectAll()}
								disabled={pickable.length === 0}
								checked={pickable.length > 0 && chosen.length === pickable.length}
								onchange={(event) => toggleAll(event.currentTarget.checked)}
							/>
						</th>
						<th>{m.name()}</th>
						{#each columns as column (column.id)}
							<th class="text-center">
								<span class="line-clamp-2 block max-w-32 min-w-20" title={column.title}>
									{column.title}
								</span>
							</th>
						{/each}
						<th>{m.studentDocumentsGuardianSheet()}</th>
						<th>{m.postalShipment()}</th>
					</tr>
				</thead>
				<tbody>
					{#each shown as row (row.participantId)}
						<StudentProgressRow
							{row}
							{columns}
							{conferenceId}
							{busy}
							picked={picked.has(row.participantId)}
							onPick={(isPicked) =>
								isPicked ? picked.add(row.participantId) : picked.delete(row.participantId)}
							onUndo={() => report({ participantIds: [row.participantId], sent: false })}
						/>
					{:else}
						<tr>
							<td colspan={columns.length + 4} class="text-base-content/70 text-center">
								{m.studentDocumentsAllDone()}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>

		<StatusLegend />

		<SelectionBar
			{conferenceId}
			{chosen}
			{busy}
			onReport={(participantIds) => report({ participantIds, sent: true })}
		/>
	</DashboardSection>
{/if}
