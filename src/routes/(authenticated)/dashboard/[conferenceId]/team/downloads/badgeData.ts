import { LIST_LIMITS } from '#lib/api/listLimits';
import { fetchAllNestedRows, fetchAllRows } from '#lib/api/allRows';
import { client, type MediaConsentStatusEnum } from '#lib/api/rumbleClient/client';
import { m } from '#lib/paraglide/messages';
import formatNames from '#lib/helpers/formatNames';
import { getFullTranslatedCountryNameFromISO3Code } from '#lib/utils/nationTranslationHelper.svelte.js';
import type { FormalityStatuses } from '#lib/components/userCard/formalities';
import { personBadge, placardBadges, type Badge, type BadgeSeat } from '#lib/helpers/badgeCsv';
import { sortedBadges, tableBadges, type SortableBadge } from './badgeOrder';
import { registrationComplete, selectBadges, type BadgeSelection } from './badgeRegistration';
import { fetchConferenceStart } from './participantStatuses';

/** The rows of the badge generator's CSVs, read when one is downloaded. */

// Only this conference's status row, not every conference the person ever attended.
function badgeUser(conferenceId: string) {
	return {
		id: true,
		givenName: true,
		familyName: true,
		pronouns: true,
		birthday: true,
		conferenceParticipants: {
			__args: { where: { conferenceId: { eq: conferenceId } }, limit: LIST_LIMITS.own },
			id: true,
			paymentStatus: true,
			termsAndConditions: true,
			guardianConsent: true,
			mediaConsent: true,
			mediaConsentStatus: true
		}
	} as const;
}

interface BadgeUser {
	id: string;
	givenName: string | null;
	familyName: string | null;
	pronouns: string | null;
}

/** A user as `badgeUser` selects them. */
interface ParticipantUser extends BadgeUser {
	birthday: Date | null;
	conferenceParticipants: FormalityStatuses[];
}

/** One person's nametag, with what it is sorted by. */
function sortableBadge({
	user,
	mediaConsentStatus,
	seat,
	label,
	complete
}: {
	user: BadgeUser;
	mediaConsentStatus: MediaConsentStatusEnum;
	seat: BadgeSeat;
	label: string;
	complete: boolean;
}): SortableBadge {
	const name = formatNames({
		givenName: user.givenName ?? undefined,
		familyName: user.familyName ?? undefined,
		options: { familyNameUppercase: false }
	});
	return {
		badge: personBadge({
			person: { name, pronouns: user.pronouns, id: user.id, mediaConsentStatus },
			seat
		}),
		label,
		familyName: user.familyName,
		complete
	};
}

/** The nametag of somebody taking part, with their photo consent and whether anything is open. */
function participantBadge({
	user,
	seat,
	label,
	startConference,
	supervisor
}: {
	user: ParticipantUser;
	seat: BadgeSeat;
	label: string;
	startConference: Date | null;
	/** Set for supervisors */
	supervisor?: { plansOwnAttendenceAtConference: boolean };
}) {
	const status = user.conferenceParticipants.at(0);
	return sortableBadge({
		user,
		mediaConsentStatus: status?.mediaConsentStatus ?? 'NOT_SET',
		seat,
		label,
		complete: registrationComplete({ status, birthday: user.birthday, startConference, supervisor })
	});
}

/** Someone holding a role that has no flag: shown by the role's name under the UN flag. */
const labelBadge = ({
	label,
	...person
}: Pick<Parameters<typeof participantBadge>[0], 'user' | 'label' | 'startConference'>) =>
	participantBadge({ ...person, label, seat: { kind: 'label', label } });

export async function committeeBadges({
	conferenceId,
	committeeId,
	selection
}: {
	conferenceId: string;
	committeeId: string;
	selection: BadgeSelection;
}): Promise<Badge[]> {
	const [committee, startConference] = await Promise.all([
		client.query.committee({
			__args: { id: committeeId },
			abbreviation: true,
			delegationMembers: {
				user: badgeUser(conferenceId),
				delegation: { assignedRole: { nation: { alpha2Code: true, alpha3Code: true } } }
			}
		}),
		fetchConferenceStart(conferenceId)
	]);
	const rows = committee.delegationMembers.flatMap(({ user, delegation }) => {
		const nation = delegation.assignedRole?.nation;
		if (!nation) return [];
		const countryName = getFullTranslatedCountryNameFromISO3Code(nation.alpha3Code);
		return [
			participantBadge({
				user,
				startConference,
				label: countryName,
				seat: {
					kind: 'nation',
					alpha2Code: nation.alpha2Code,
					countryName,
					committee: committee.abbreviation
				}
			})
		];
	});
	return sortedBadges(selectBadges({ rows, selection }));
}

/** The conference whose nametags are read, and its start, which decides who is of age. */
interface BadgeSource {
	conferenceId: string;
	startConference: Date | null;
}

const badgeSource = async (conferenceId: string): Promise<BadgeSource> => ({
	conferenceId,
	startConference: await fetchConferenceStart(conferenceId)
});

/** Every delegate of a nation, in whatever committee (or none yet). */
async function nationBadgeRows({ conferenceId, startConference }: BadgeSource) {
	const members = await fetchAllRows((page) =>
		client.query.delegationMembers({
			__args: {
				where: {
					conference: { id: { eq: conferenceId } },
					delegation: { assignedRole: { kind: { eq: 'NATION' } } }
				},
				orderBy: { id: 'asc' },
				...page
			},
			user: badgeUser(conferenceId),
			assignedCommittee: { abbreviation: true },
			delegation: { assignedRole: { nation: { alpha2Code: true, alpha3Code: true } } }
		})
	);
	return members.flatMap(({ user, assignedCommittee, delegation }) => {
		const nation = delegation.assignedRole?.nation;
		if (!nation) return [];
		const countryName = getFullTranslatedCountryNameFromISO3Code(nation.alpha3Code);
		return [
			{
				...participantBadge({
					user,
					startConference,
					label: countryName,
					seat: {
						kind: 'nation',
						alpha2Code: nation.alpha2Code,
						countryName,
						committee: assignedCommittee?.abbreviation
					}
				}),
				alpha3Code: nation.alpha3Code
			}
		];
	});
}

async function nonStateActorBadgeRows({ conferenceId, startConference }: BadgeSource) {
	const members = await fetchAllRows((page) =>
		client.query.delegationMembers({
			__args: {
				where: {
					conference: { id: { eq: conferenceId } },
					delegation: { assignedRole: { kind: { eq: 'NON_STATE_ACTOR' } } }
				},
				orderBy: { id: 'asc' },
				...page
			},
			user: badgeUser(conferenceId),
			delegation: { assignedRole: { name: true } }
		})
	);
	return members.flatMap(({ user, delegation }) =>
		delegation.assignedRole
			? [labelBadge({ user, startConference, label: delegation.assignedRole.name ?? '' })]
			: []
	);
}

async function singleParticipantBadgeRows({ conferenceId, startConference }: BadgeSource) {
	const singles = await fetchAllRows((page) =>
		client.query.singleParticipants({
			__args: {
				where: {
					conference: { id: { eq: conferenceId } },
					assignedRoleId: { isNotNull: true }
				},
				orderBy: { id: 'asc' },
				...page
			},
			user: badgeUser(conferenceId),
			assignedRole: { name: true }
		})
	);
	return singles.flatMap(({ user, assignedRole }) =>
		assignedRole ? [labelBadge({ user, startConference, label: assignedRole.name ?? '' })] : []
	);
}

/** Supervisors with at least one student who got a seat; the others have nothing to attend. */
async function supervisorBadgeRows({ conferenceId, startConference }: BadgeSource) {
	const supervisors = await fetchAllNestedRows((page) =>
		client.query.conferenceSupervisors({
			__args: {
				where: { conference: { id: { eq: conferenceId } } },
				orderBy: { id: 'asc' },
				...page
			},
			user: badgeUser(conferenceId),
			plansOwnAttendenceAtConference: true,
			supervisedDelegationMembers: {
				__args: { limit: LIST_LIMITS.supervised },
				delegation: { applied: true, assignedRoleId: true }
			},
			supervisedSingleParticipants: {
				__args: { limit: LIST_LIMITS.supervised },
				applied: true,
				assignedRole: { id: true }
			}
		})
	);
	return supervisors
		.filter(
			(supervisor) =>
				supervisor.supervisedDelegationMembers.some(
					(member) => member.delegation.applied && member.delegation.assignedRoleId
				) ||
				supervisor.supervisedSingleParticipants.some(
					(single) => single.applied && single.assignedRole
				)
		)
		.map(({ user, plansOwnAttendenceAtConference }) =>
			participantBadge({
				user,
				startConference,
				supervisor: { plansOwnAttendenceAtConference },
				label: m.supervisor(),
				seat: { kind: 'image', label: m.supervisor(), image: 'supervisor' }
			})
		);
}

/** Everyone without a nation: non-state actors, individual roles and supervisors. */
const otherBadgeRows = async (source: BadgeSource) =>
	(
		await Promise.all([
			nonStateActorBadgeRows(source),
			singleParticipantBadgeRows(source),
			supervisorBadgeRows(source)
		])
	).flat();

/** A file of one kind of people, from the function that reads their rows. */
const badgeFile =
	(readRows: (source: BadgeSource) => Promise<SortableBadge[]>) =>
	async ({ conferenceId, selection }: { conferenceId: string; selection: BadgeSelection }) =>
		sortedBadges(
			selectBadges({ rows: await readRows(await badgeSource(conferenceId)), selection })
		);

export const nonStateActorBadges = badgeFile(nonStateActorBadgeRows);
export const singleParticipantBadges = badgeFile(singleParticipantBadgeRows);
export const supervisorBadges = badgeFile(supervisorBadgeRows);

/**
 * The nametags `selection: 'complete'` leaves out of a section's files, in one file: nations first,
 * then everyone else.
 */
export async function incompleteBadges({
	conferenceId,
	section
}: {
	conferenceId: string;
	/** The files per committee hold no delegate without a committee, those per table do. */
	section: 'committees' | 'tables';
}): Promise<Badge[]> {
	const source = await badgeSource(conferenceId);
	const [nations, others] = await Promise.all([nationBadgeRows(source), otherBadgeRows(source)]);
	const listed = nations.filter((row) => section === 'tables' || row.badge.committee);
	return [listed, others].flatMap((rows) =>
		sortedBadges(selectBadges({ rows, selection: 'incomplete' }))
	);
}

export async function teamMemberBadges(conferenceId: string) {
	const members = await client.query.teamMembers({
		__args: { where: { conferenceId: { eq: conferenceId } } },
		user: { id: true, givenName: true, familyName: true, pronouns: true }
	});
	return sortedBadges(
		members.map(({ user }) =>
			sortableBadge({
				user,
				mediaConsentStatus: 'ALLOWED_ALL',
				label: m.teamBadge(),
				// the team registers for nothing
				complete: true,
				seat: { kind: 'label', label: m.teamBadge() }
			})
		)
	);
}

/**
 * The nametags handed out at one check-in table (`team/check-in`), in the order of its sign: the
 * delegates of the nations it serves, then, at the table for everyone without a nation, the
 * non-state actors, individual roles and supervisors.
 */
export async function checkInTableBadges({
	conferenceId,
	binCount,
	index,
	selection
}: {
	conferenceId: string;
	/** The count the bins were split into. */
	binCount: number;
	index: number;
	selection: BadgeSelection;
}): Promise<Badge[]> {
	const groups = await client.query.nametagBinGroups({
		__args: { conferenceId, binCount, index },
		nationAlpha3Code: true,
		sortName: true
	});
	const nationNames = new Map(
		groups.flatMap((group) =>
			group.nationAlpha3Code
				? [[group.nationAlpha3Code.toUpperCase(), group.sortName] as const]
				: []
		)
	);
	const servesOthers = groups.some((group) => !group.nationAlpha3Code);

	const source = await badgeSource(conferenceId);
	const [nations, others] = await Promise.all([
		nationNames.size > 0 ? nationBadgeRows(source) : [],
		servesOthers ? otherBadgeRows(source) : []
	]);
	return tableBadges({
		nations: selectBadges({ rows: nations, selection }),
		nationNames,
		others: selectBadges({ rows: others, selection })
	});
}

/** Table placards for every seat of every committee: the nations and the non-state actors. */
export async function placardData(conferenceId: string) {
	const [committeeSeats, nonStateActors] = await Promise.all([
		client.query.committees({
			__args: { where: { conferenceId: { eq: conferenceId } }, limit: LIST_LIMITS.committees },
			abbreviation: true,
			roles: {
				__args: { limit: LIST_LIMITS.committeeRoles },
				nation: { alpha2Code: true, alpha3Code: true }
			},
			delegationMembers: {
				__args: { limit: 500 },
				delegation: { assignedRole: { kind: true, name: true } }
			}
		}),
		client.query.conferenceRoles({
			__args: { where: { conferenceId: { eq: conferenceId }, kind: { eq: 'NON_STATE_ACTOR' } } },
			name: true
		})
	]);
	const committees = committeeSeats.map((committee) => ({
		abbreviation: committee.abbreviation,
		nations: committee.roles.flatMap((role) => (role.nation ? [role.nation] : [])),
		nonStateActors: committee.delegationMembers.flatMap(({ delegation }) =>
			delegation.assignedRole?.kind === 'NON_STATE_ACTOR' && delegation.assignedRole.name
				? [delegation.assignedRole.name]
				: []
		)
	}));
	const seated = new Set(committees.flatMap((committee) => committee.nonStateActors));
	return placardBadges({
		committees,
		unseatedNonStateActors: nonStateActors.flatMap((role) =>
			role.name && !seated.has(role.name) ? [role.name] : []
		),
		countryName: getFullTranslatedCountryNameFromISO3Code
	});
}
