<script lang="ts">
	import { LIST_LIMITS } from '#lib/api/listLimits';
	import { logger } from '#lib/logger';
	import { toast } from 'svelte-sonner';
	import { fetchAllNestedRows, fetchAllRows } from '#lib/api/allRows';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { downloadCSV } from '#lib/utils/downloadHelpers';
	import { getFullTranslatedCountryNameFromISO3Code } from '#lib/utils/nationTranslationHelper.svelte.js';
	import DownloadButton from './DownloadButton.svelte';
	import { fetchParticipantStatusesByUser } from './participantStatuses';
	import {
		defaultStatus,
		exportRow,
		formatSupervisorNames,
		type ExportedUser,
		type RoleColumns
	} from './participantStatusRows';

	interface Props {
		conferenceId: string;
	}

	let { conferenceId }: Props = $props();

	let loading = $state(false);

	const exportUser = {
		id: true,
		email: true,
		givenName: true,
		familyName: true
	} as const;
	const supervisorNames = {
		__args: { limit: LIST_LIMITS.supervisors },
		user: { givenName: true, familyName: true }
	} as const;

	function fetchNationDelegations() {
		return fetchAllNestedRows((page) =>
			client.query.delegations({
				__args: {
					where: {
						conferenceId: { eq: conferenceId },
						assignedRole: { kind: { eq: 'NATION' } }
					},
					orderBy: { id: 'asc' },
					...page
				},
				id: true,
				assignedRole: { nation: { alpha3Code: true } },
				members: {
					__args: { limit: LIST_LIMITS.delegationMembers },
					id: true,
					user: exportUser,
					assignedCommittee: { name: true },
					supervisors: supervisorNames
				}
			})
		);
	}

	function fetchNsaDelegations() {
		return fetchAllNestedRows((page) =>
			client.query.delegations({
				__args: {
					where: {
						conferenceId: { eq: conferenceId },
						assignedRole: { kind: { eq: 'NON_STATE_ACTOR' } }
					},
					orderBy: { id: 'asc' },
					...page
				},
				id: true,
				assignedRole: { name: true },
				members: {
					__args: { limit: LIST_LIMITS.delegationMembers },
					id: true,
					user: exportUser,
					supervisors: supervisorNames
				}
			})
		);
	}

	function fetchSingleParticipants() {
		return fetchAllRows((page) =>
			client.query.singleParticipants({
				__args: {
					where: {
						conference: { id: { eq: conferenceId } },
						assignedRoleId: { isNotNull: true }
					},
					orderBy: { id: 'asc' },
					...page
				},
				id: true,
				user: exportUser,
				assignedRole: { name: true },
				supervisors: supervisorNames
			})
		);
	}

	function fetchAttendingSupervisors() {
		return fetchAllRows((page) =>
			client.query.conferenceSupervisors({
				__args: {
					where: {
						conference: { id: { eq: conferenceId } },
						plansOwnAttendenceAtConference: { eq: true }
					},
					orderBy: { id: 'asc' },
					...page
				},
				id: true,
				user: exportUser
			})
		);
	}

	const getParticipantStatusExport = async () => {
		loading = true;
		try {
			const [nationDelegations, nsaDelegations, singleParticipants, supervisors, statusMap] =
				await Promise.all([
					fetchNationDelegations(),
					fetchNsaDelegations(),
					fetchSingleParticipants(),
					fetchAttendingSupervisors(),
					fetchParticipantStatusesByUser(conferenceId)
				]);

			const row = ({ user, role }: { user: ExportedUser; role: RoleColumns }) =>
				exportRow({ user, role, status: statusMap.get(user.id) ?? defaultStatus });

			const rows: string[][] = [
				// Delegations (nation assigned)
				...nationDelegations.flatMap((delegation) => {
					const nationName = getFullTranslatedCountryNameFromISO3Code(
						delegation.assignedRole?.nation?.alpha3Code ?? ''
					);
					return delegation.members.map((member) =>
						row({
							user: member.user,
							role: {
								roleType: 'Delegation',
								roleName: nationName,
								committee: member.assignedCommittee?.name,
								supervisors: formatSupervisorNames(member.supervisors)
							}
						})
					);
				}),
				// NSAs
				...nsaDelegations.flatMap((delegation) =>
					delegation.members.map((member) =>
						row({
							user: member.user,
							role: {
								roleType: 'NSA',
								roleName: delegation.assignedRole?.name ?? '',
								supervisors: formatSupervisorNames(member.supervisors)
							}
						})
					)
				),
				// Single participants
				...singleParticipants.map((participant) =>
					row({
						user: participant.user,
						role: {
							roleType: 'SingleParticipant',
							roleName: participant.assignedRole?.name ?? '',
							supervisors: formatSupervisorNames(participant.supervisors)
						}
					})
				),
				// Supervisors, who have no supervisors of their own
				...supervisors.map((supervisor) =>
					row({ user: supervisor.user, role: { roleType: 'Supervisor', roleName: 'Supervisor' } })
				)
			];

			if (rows.length === 0) {
				logger.error('No data found');
				toast.error(m.httpGenericError());
				return;
			}

			const header = [
				'userId',
				'email',
				'givenName',
				'familyName',
				'roleType',
				'roleName',
				'committeeAssignment',
				'supervisors',
				'termsAndConditions',
				'guardianConsent',
				'mediaConsent',
				'postalStatusSummary',
				'mediaConsentStatus',
				'paymentStatus',
				'didAttend',
				'combinedStatus'
			];

			downloadCSV({ header, data: rows, filename: `ParticipantStatus_${conferenceId}.csv` });
		} finally {
			loading = false;
		}
	};
</script>

<DownloadButton
	onclick={() => getParticipantStatusExport()}
	title={m.downloadParticipantStatuses()}
	{loading}
/>
