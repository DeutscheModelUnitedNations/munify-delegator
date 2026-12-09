import { owesOwnFormalities } from '#lib/helpers/owesOwnFormalities';
import type { ParticipantRow } from './types';
import { getAgeAtConference } from '#lib/helpers/ageChecker';
import { documentsStatusOf, type DocumentStatus } from '#lib/documents/status';
import { asDocumentStatus } from '#lib/components/documents/labels';
import type { ConferenceParticipants } from './conferenceParticipants';
import { splitRole } from '#lib/helpers/conferenceRole';
import { postalShipmentOf } from '#lib/helpers/postalShipment';

type Registrations = Omit<ConferenceParticipants, 'conference'>;

/** The rows of each registration list; the live query's subscription surface is not needed. */
export type QueryData = {
	[K in keyof Registrations]: ReadonlyArray<Registrations[K][number]>;
};

/**
 * Each participant row's documents as one status (`documentsStatusOf`), from the entries of
 * `documentStatuses`. A row without entries has nothing to sign.
 */
export function documentSummaries(
	entries: ReadonlyArray<{ participantId: string; status: string }>
): Map<string, DocumentStatus> {
	const byParticipant = Map.groupBy(entries, ({ participantId }) => participantId);
	return new Map(
		[...byParticipant].map(([participantId, own]) => [
			participantId,
			documentsStatusOf(own.map(({ status }) => asDocumentStatus(status)))
		])
	);
}

/** Whether documents still wait for someone: neither complete nor asked of the person. */
export const documentsOpen = (status: DocumentStatus) =>
	status !== 'COMPLETE' && status !== 'NOT_REQUIRED';

function hasBirthdayDuring({
	birthday,
	startConference,
	endConference
}: {
	birthday: Date | null;
	startConference: Date | string | undefined;
	endConference: Date | string | undefined;
}): boolean {
	if (!birthday || !startConference || !endConference) return false;
	const start = typeof startConference === 'string' ? new Date(startConference) : startConference;
	const end = typeof endConference === 'string' ? new Date(endConference) : endConference;

	// Check the conference year(s) for a birthday match
	const years = new Set([start.getFullYear(), end.getFullYear()]);
	for (const year of years) {
		const bdayInYear = new Date(year, birthday.getMonth(), birthday.getDate());
		if (bdayInYear >= start && bdayInYear <= end) return true;
	}
	return false;
}

type ParticipantUser = QueryData['delegationMembers'][number]['user'];
type ParticipantStatus = QueryData['participantStatuses'][number];
type WaitingListEntry = QueryData['waitingListEntries'][number];

/** The waiting list columns of a person's row, from their entry if they have one. */
function waitingListFields(entry: WaitingListEntry | undefined) {
	return {
		onWaitingList: !!entry && !entry.assignedAt,
		waitingListSince: entry ? new Date(entry.createdAt) : null,
		seatedFromWaitingListAt: entry?.assignedAt ? new Date(entry.assignedAt) : null
	} satisfies Partial<ParticipantRow>;
}

/** The registration-specific part of a row; everything else comes from the user and status. */
type RoleFields = Pick<
	ParticipantRow,
	| 'role'
	| 'nationAlpha2Code'
	| 'nationAlpha3Code'
	| 'nsaName'
	| 'nsaIcon'
	| 'committee'
	| 'school'
	| 'isHeadDelegate'
	| 'assignedRoleName'
	| 'assignedRoleIcon'
	| 'teamRole'
	| 'plansOwnAttendance'
	| 'accepted'
>;

const noRoleFields = {
	nationAlpha2Code: null,
	nationAlpha3Code: null,
	nsaName: null,
	nsaIcon: null,
	committee: null,
	school: null,
	isHeadDelegate: null,
	assignedRoleName: null,
	assignedRoleIcon: null,
	teamRole: null,
	plansOwnAttendance: null
} satisfies Omit<RoleFields, 'role' | 'accepted'>;

/** The columns that come straight from the user row. */
function userFields({ user, birthday }: { user: ParticipantUser; birthday: Date | null }) {
	return {
		userId: user.id,
		given_name: user.givenName,
		family_name: user.familyName,
		email: user.email,
		phone: user.phone ?? null,
		birthday,
		gender: user.gender ?? null,
		pronouns: user.pronouns ?? null,
		foodPreference: user.foodPreference ?? null,
		city: user.city ?? null,
		country: user.country ?? null,
		participationCount: user.conferenceParticipationsCount ?? 0
	} satisfies Partial<ParticipantRow>;
}

/**
 * The administrative columns; a participant without a status row has a pending payment and no
 * documents to sign.
 */
function statusFields({
	status,
	documentsStatus,
	postalLostAfterDays
}: {
	status: ParticipantStatus | undefined;
	documentsStatus: DocumentStatus | undefined;
	postalLostAfterDays: number;
}) {
	const postalSentAt = status?.postalSentAt ? new Date(status.postalSentAt) : null;
	const postalArrivedAt = status?.postalArrivedAt ? new Date(status.postalArrivedAt) : null;
	return {
		paymentStatus: status?.paymentStatus ?? 'PENDING',
		documentsStatus: documentsStatus ?? 'NOT_REQUIRED',
		postalShipment: postalShipmentOf({
			sentAt: postalSentAt,
			arrivedAt: postalArrivedAt,
			lostAfterDays: postalLostAfterDays
		}),
		postalSentAt,
		postalArrivedAt,
		didAttend: status?.didAttend ?? null,
		documentNumber: status?.assignedDocumentNumber ?? null,
		accessCardId: status?.accessCardId ?? null
	} satisfies Partial<ParticipantRow>;
}

/**
 * An accepted participant (not a team member) whose payment or documents are not complete; a
 * supervisor only while they attend in person (`owesOwnFormalities`).
 */
function hasOpenIssue({
	roleFields,
	status
}: {
	roleFields: RoleFields;
	status: ReturnType<typeof statusFields>;
}): boolean {
	if (!roleFields.accepted || roleFields.role === 'TEAM_MEMBER') return false;
	const supervisor =
		roleFields.role === 'SUPERVISOR'
			? { plansOwnAttendenceAtConference: roleFields.plansOwnAttendance === true }
			: null;
	if (!owesOwnFormalities(supervisor)) return false;
	return status.paymentStatus !== 'DONE' || documentsOpen(status.documentsStatus);
}

function buildRow({
	user,
	status,
	documentsStatus,
	waiting,
	roleFields,
	startConference,
	endConference,
	postalLostAfterDays
}: {
	user: ParticipantUser;
	status: ParticipantStatus | undefined;
	documentsStatus: DocumentStatus | undefined;
	waiting: WaitingListEntry | undefined;
	roleFields: RoleFields;
	startConference: Date | string | undefined;
	endConference: Date | string | undefined;
	postalLostAfterDays: number;
}): ParticipantRow {
	const birthday = user.birthday ? new Date(user.birthday) : null;
	const statuses = statusFields({ status, documentsStatus, postalLostAfterDays });
	return {
		...userFields({ user, birthday }),
		...roleFields,
		...statuses,
		...waitingListFields(waiting),
		hasOpenIssue: hasOpenIssue({ roleFields, status: statuses }),
		ageAtConference:
			birthday && startConference
				? (getAgeAtConference({ birthday, startConference }) ?? null)
				: null,
		hasBirthdayDuringConference: hasBirthdayDuring({ birthday, startConference, endConference })
	};
}

export function transformParticipants({
	queryData,
	startConference,
	endConference,
	postalLostAfterDays = 14
}: {
	queryData: QueryData;
	startConference: Date | string | undefined;
	endConference: Date | string | undefined;
	/** The conference's `postalLostAfterDays`. */
	postalLostAfterDays?: number;
}): ParticipantRow[] {
	const statusMap = new Map<string, ParticipantStatus>();
	for (const s of queryData.participantStatuses) {
		statusMap.set(s.user.id, s);
	}

	const waitingMap = new Map(queryData.waitingListEntries.map((entry) => [entry.user.id, entry]));
	const documents = documentSummaries(queryData.documentStatuses);

	const row = ({ user, roleFields }: { user: ParticipantUser; roleFields: RoleFields }) => {
		const status = statusMap.get(user.id);
		return buildRow({
			user,
			status,
			documentsStatus: status && documents.get(status.id),
			waiting: waitingMap.get(user.id),
			roleFields,
			startConference,
			endConference,
			postalLostAfterDays
		});
	};

	const registered = [
		...queryData.delegationMembers.map((entry) => {
			const { nation, nonStateActor } = splitRole(entry.delegation.assignedRole);
			return row({
				user: entry.user,
				roleFields: {
					...noRoleFields,
					role: 'DELEGATION_MEMBER',
					nationAlpha2Code: nation?.alpha2Code ?? null,
					nationAlpha3Code: nation?.alpha3Code ?? null,
					nsaName: nonStateActor?.name ?? null,
					nsaIcon: nonStateActor?.icon ?? null,
					committee: entry.assignedCommittee?.name ?? null,
					school: entry.school?.name ?? null,
					isHeadDelegate: entry.isHeadDelegate,
					accepted: !!entry.delegation.assignedRole
				}
			});
		}),
		...queryData.conferenceSupervisors.map((entry) =>
			row({
				user: entry.user,
				roleFields: {
					...noRoleFields,
					role: 'SUPERVISOR',
					school: entry.school?.name ?? null,
					plansOwnAttendance: entry.plansOwnAttendenceAtConference,
					accepted:
						entry.supervisedDelegationMembers.some((dm) => !!dm.delegation.assignedRoleId) ||
						entry.supervisedSingleParticipants.some((sp) => !!sp.assignedRole)
				}
			})
		),
		...queryData.singleParticipants.map((entry) =>
			row({
				user: entry.user,
				roleFields: {
					...noRoleFields,
					role: 'SINGLE_PARTICIPANT',
					school: entry.school?.name ?? null,
					assignedRoleName: entry.assignedRole?.name ?? null,
					assignedRoleIcon: entry.assignedRole?.icon ?? null,
					accepted: !!entry.assignedRole
				}
			})
		),
		...queryData.teamMembers.map((entry) =>
			row({
				user: entry.user,
				roleFields: {
					...noRoleFields,
					role: 'TEAM_MEMBER',
					teamRole: entry.role,
					accepted: true
				}
			})
		)
	];

	// One row per person, keyed by user id in the grid (two rows with one key crash its keyed
	// `#each`, #738). The database allows one part per person, but each registration type is its own
	// live query: while a part is swapped (single participant → delegation member, team ↔
	// participant), one list can already hold the new part while another still holds the old one.
	// The first part is kept until the other list catches up.
	const registeredUsers = new Set<string>();
	const unique = registered.filter((entry) => {
		if (registeredUsers.has(entry.userId)) return false;
		registeredUsers.add(entry.userId);
		return true;
	});

	// People still waiting who hold no registration here are rows of their own.
	const waiting = queryData.waitingListEntries
		.filter((entry) => !entry.assignedAt && !registeredUsers.has(entry.user.id))
		.map((entry) =>
			row({
				user: entry.user,
				roleFields: {
					...noRoleFields,
					role: 'WAITING_LIST',
					school: entry.school?.name ?? null,
					accepted: false
				}
			})
		);

	return [...unique, ...waiting];
}
